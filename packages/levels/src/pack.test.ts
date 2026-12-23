import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { loadPack } from "./node.js";
import { parsePack } from "./pack.js";

const example = parse(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
const manifest = "format: 1\nid: team-template\ntitle:\n  fr: Notre gabarit\n  en: Our template\n";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function pack(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "zeroemit-pack-"));
  dirs.push(dir);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(dir, path, ".."), { recursive: true });
    await writeFile(join(dir, path), content);
  }
  return dir;
}

const level = (id: string, act: number, order: number, mode = "local") =>
  stringify({ ...example, id, act, order, mode, ...(mode === "local" ? { tests: { "tests/main.nf.test": "// test\n" } } : {}) });

describe("parsePack", () => {
  it("reads a manifest", () => {
    expect(parsePack(manifest)).toEqual({ ok: true, pack: { format: 1, id: "team-template", title: { fr: "Notre gabarit", en: "Our template" } } });
  });

  it("reports wrong fields with their position", () => {
    const result = parsePack("format: 2\nid: Team\ntitle: {fr: a, en: b}\nlogo: x.png\n");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((i) => [i.path, i.line])).toEqual([
        ["/logo", 4],
        ["/format", 1],
        ["/id", 2],
      ]);
    }
  });
});

describe("prologue pages", () => {
  const page = { id: "survey", title: { fr: "Ici Rachel", en: "Rachel here" }, paragraphs: [{ fr: "Un relevé", en: "A reading" }] };
  const read = (...prologue: unknown[]) => parsePack(manifest + stringify({ prologue }));

  it("preserves reading order and both languages", () => {
    const pages = [page, { ...page, id: "field" }];
    const result = read(...pages);
    expect(result.ok && result.pack.prologue).toEqual(pages);
  });

  it("rejects incomplete translations, missing paragraphs and duplicate ids", () => {
    expect(read().ok).toBe(false);
    expect(read({ ...page, paragraphs: [] }).ok).toBe(false);
    expect(read({ ...page, paragraphs: [{ fr: "Seul" }] }).ok).toBe(false);
    const duplicate = read(page, page);
    expect(!duplicate.ok && duplicate.issues[0]?.path).toBe("/prologue/1/id");
  });
});

describe("act screens (ADR 0031)", () => {
  const screens = (act: number) => `  - act: ${act}\n    opening: {fr: Ouverture ${act}, en: Opening ${act}}\n    closing: {fr: Clôture ${act}, en: Closing ${act}}\n`;

  it("are optional, and read in both languages", () => {
    const result = parsePack(`${manifest}acts:\n${screens(1)}`);
    expect(result.ok ? result.pack.acts : result).toEqual([
      { act: 1, opening: { fr: "Ouverture 1", en: "Opening 1" }, closing: { fr: "Clôture 1", en: "Closing 1" } },
    ]);
  });

  it("are given once per act, each with both screens", () => {
    const twice = parsePack(`${manifest}acts:\n${screens(1)}${screens(1)}`);
    expect(twice.ok ? [] : twice.issues.map((i) => [i.path, i.message])).toEqual([["/acts/1/act", "act 1 already has its screens"]]);
    const half = parsePack(`${manifest}acts:\n  - act: 2\n    opening: {fr: a, en: b}\n`);
    expect(half.ok ? [] : half.issues.map((i) => i.path)).toEqual(["/acts/0"]);
    const extra = parsePack(`${manifest}acts:\n  - act: 2\n    opening: {fr: a, en: b}\n    closing: {fr: a, en: b}\n    music: x\n`);
    expect(extra.ok ? [] : extra.issues.map((i) => i.path)).toEqual(["/acts/0/music"]);
  });

  it("must belong to an act that has levels", async () => {
    const loaded = await loadPack(await pack({ "pack.yaml": `${manifest}acts:\n${screens(1)}${screens(3)}`, "act-1/a.yaml": level("a", 1, 1) }));
    expect(loaded.issues).toEqual([{ file: "pack.yaml", issue: { path: "/acts/1/act", message: "act 3 has screens but no level" } }]);
  });
});

describe("loadPack", () => {
  it("loads the levels below the manifest, sorted by act and order", async () => {
    const dir = await pack({
      "pack.yaml": manifest,
      "act-2/b.yaml": level("second", 2, 1),
      "act-1/a.yaml": level("first-b", 1, 2),
      "act-1/c.yaml": level("first-a", 1, 1, "browser"),
      "notes.md": "not a level",
    });
    const loaded = await loadPack(dir);
    expect(loaded.issues).toEqual([]);
    expect(loaded.pack?.id).toBe("team-template");
    expect(loaded.levels.map((l) => [l.file, l.level.id])).toEqual([
      ["act-1/c.yaml", "first-a"],
      ["act-1/a.yaml", "first-b"],
      ["act-2/b.yaml", "second"],
    ]);
  });

  it("requires pack.yaml", async () => {
    const loaded = await loadPack(await pack({ "a.yaml": level("a", 1, 1) }));
    expect(loaded.pack).toBeNull();
    expect(loaded.issues).toEqual([{ file: "pack.yaml", issue: { path: "", message: "missing pack.yaml: not a level pack" } }]);
  });

  it("reports invalid levels with their file, duplicate ids and places", async () => {
    const loaded = await loadPack(
      await pack({
        "pack.yaml": manifest,
        "a.yaml": level("same", 1, 1),
        "b.yaml": level("same", 1, 1),
        "c.yaml": "id: broken\n",
      }),
    );
    expect(loaded.levels).toHaveLength(2);
    expect(loaded.issues.filter((i) => i.file === "c.yaml").length).toBeGreaterThan(0);
    expect(loaded.issues.filter((i) => i.file !== "c.yaml")).toEqual([
      { file: "b.yaml", issue: { path: "/id", message: "duplicate level id 'same' (also in a.yaml)" } },
      { file: "b.yaml", issue: { path: "/order", message: "act 1 already has a level at order 1 (a.yaml)" } },
    ]);
  });
});
