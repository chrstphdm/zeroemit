import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { formatList } from "./list.js";
import { loadPacks } from "./packs.js";

const example = parse(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
const level = (id: string, act: number, order: number, title: string) =>
  stringify({ ...example, id, act, order, mode: "local", title: { fr: title, en: `${title} (en)` } });

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function pack(id: string, files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "zeroemit-cli-"));
  dirs.push(dir);
  await writeFile(join(dir, "pack.yaml"), `format: 1\nid: ${id}\ntitle:\n  fr: Pack ${id}\n  en: ${id} pack\n`);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(dir, path, ".."), { recursive: true });
    await writeFile(join(dir, path), content);
  }
  return dir;
}

describe("zeroemit list", () => {
  it("lists the local levels of each pack by act; the game has none yet", async () => {
    const team = await pack("team", { "b.yaml": level("modules", 2, 1, "Les modules"), "a.yaml": level("layout", 1, 1, "L'arborescence") });
    const { packs, errors } = await loadPacks([team]);
    expect(errors).toEqual([]);
    expect(formatList(packs, "fr")).toBe(
      [
        "Zero Emit (zeroemit)",
        "  aucun exercice en mode local pour l'instant",
        "Pack team (team)",
        "  Acte 1",
        "    1.1   layout                      L'arborescence",
        "  Acte 2",
        "    2.1   modules                     Les modules",
      ].join("\n"),
    );
    expect(formatList(packs, "en")).toContain("  Act 1\n    1.1   layout                      L'arborescence (en)");
  });

  it("reports invalid packs and pack ids used twice", async () => {
    const broken = await pack("team", { "a.yaml": "id: x\n" });
    const twice = await pack("zeroemit", {});
    const { errors } = await loadPacks([broken, twice]);
    expect(errors.some((e) => e.startsWith(`${broken}/a.yaml:`))).toBe(true);
    expect(errors).toContain(`${twice}: pack id 'zeroemit' is already used by ${join(new URL("../../../levels/", import.meta.url).pathname)}`);
  });
});
