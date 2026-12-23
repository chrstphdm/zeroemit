import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { init, sync } from "./commands.js";
import { localLevel, makePack } from "./fixtures.test-support.js";
import { currentExercise, findWorkspace, saveState, STATE_FILE } from "./state.js";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function fixture() {
  const parent = await mkdtemp(join(tmpdir(), "zeroemit-sync-"));
  dirs.push(parent);
  const team = await makePack("team", dirs, {
    "a.yaml": localLevel("layout", 1, 1, "Dossiers"),
    "c.yaml": localLevel("modules", 1, 3, "Modules"),
  });
  const root = join(parent, "play");
  expect((await init(parent, root, [team], "fr")).code).toBe(0);
  await writeFile(join(team, "b.yaml"), localLevel("middle", 1, 2, "Étape ajoutée"));
  return { root, team, parent, stateFile: join(root, STATE_FILE) };
}

describe("zeroemit sync", () => {
  it("adds missing exercises in pack order, keeping language, files, hints, drafts and scores", async () => {
    const { root, stateFile } = await fixture();
    const before = (await findWorkspace(root))!;
    const campaign = Object.keys(before.state.exercises).filter(key => key.startsWith("zeroemit/"));
    const finale = campaign.at(-1)!;
    const dir = before.state.exercises[finale]!.dir;
    await rm(join(root, dir), { recursive: true });
    delete before.state.exercises[finale];
    for (const entry of Object.values(before.state.exercises)) entry.done = true;
    const existing = before.state.exercises["team/modules"]!;
    Object.assign(existing, { hints: 2, draft: "draft", best: { code: "best", seed: 3, score: 85 } });
    await saveState(before);
    const inside = join(root, existing.dir);
    await writeFile(join(inside, "main.nf"), "my changes");
    await writeFile(join(inside, "notes.txt"), "keep");
    const result = await sync(inside, "en");
    expect(result).toMatchObject({ code: 0, out: ["2 exercises added.", dir, "team/01-02-middle"] });
    const after = (await findWorkspace(root))!.state;
    for (const [key, progress] of Object.entries(before.state.exercises)) expect(after.exercises[key]).toEqual(progress);
    expect(after.packs).toEqual(before.state.packs);
    expect(Object.keys(after.exercises)).toEqual([...campaign, "team/layout", "team/middle", "team/modules"]);
    expect(currentExercise(after)).toBe(finale);
    expect(after.exercises[finale]).toEqual({ dir, done: false, hints: 0 });
    expect(await readFile(join(root, dir, "main.nf"), "utf8")).toContain("workflow");
    expect(await readFile(join(root, "team/01-02-middle/README.md"), "utf8")).toMatch(/^# Étape ajoutée\n/);
    expect(await readFile(join(inside, "main.nf"), "utf8")).toBe("my changes");
    expect(await readFile(join(inside, "notes.txt"), "utf8")).toBe("keep");
    const saved = await stat(stateFile);
    expect(await sync(root, "fr")).toMatchObject({ code: 0, out: ["Exercices à jour."] });
    expect((await stat(stateFile)).mtimeMs).toBe(saved.mtimeMs);
  });

  it.each(["directory", "file", "link", "dangling link", "pack link", "state link", "metadata link"])(
    "refuses a %s before creating any exercise or changing progress",
    async (kind) => {
      const { root, parent, team, stateFile } = await fixture();
      await writeFile(join(team, "d.yaml"), localLevel("last", 1, 4, "Fin"));
      const target = join(root, "team/01-04-last");
      const before = await readFile(stateFile, "utf8");
      const outside = join(parent, "outside");
      await mkdir(outside);
      if (kind === "directory") await mkdir(target);
      else if (kind === "file") await writeFile(target, "mine");
      else if (kind === "link") await symlink(outside, target, "dir");
      else if (kind === "dangling link") await symlink(join(outside, "missing"), target, "dir");
      else {
        const original = kind === "pack link" ? join(root, "team") : kind === "state link" ? stateFile : join(root, ".zeroemit");
        const saved = join(parent, "saved");
        await rename(original, saved);
        await symlink(saved, original, kind === "state link" ? "file" : "dir");
      }
      expect((await sync(root, "fr")).code).toBe(1);
      expect(await readFile(stateFile, "utf8")).toBe(before);
      expect(await readdir(outside)).toEqual([]);
      expect(await readdir(join(root, "team"))).not.toContain("01-02-middle");
      if (kind === "file") expect(await readFile(target, "utf8")).toBe("mine");
    },
  );

  it("rolls back only newly created exercises when creating the second one fails", async () => {
    const { root, team, stateFile } = await fixture();
    const before = await readFile(stateFile, "utf8");
    // A file named bin prevents the station launcher from being installed.
    await writeFile(join(team, "d.yaml"), localLevel("last", 1, 4, "Fin").replace(/^files:$/m, 'files:\n  bin: "occupied"'));
    const result = await sync(root, "en");
    expect(result.code).toBe(1);
    expect(result.err[0]).toBe("Could not sync exercises.");
    expect(await readFile(stateFile, "utf8")).toBe(before);
    expect((await readdir(join(root, "team"))).sort()).toEqual(["01-01-layout", "01-03-modules"]);
    expect(await readdir(join(root, ".zeroemit"))).toEqual(["state.json"]);
  });

  it("refuses a missing workspace or an invalid pack without installing files", async () => {
    const { root, parent, team, stateFile } = await fixture();
    expect((await sync(parent, "en")).code).toBe(1);
    const before = await readFile(stateFile, "utf8");
    await writeFile(join(team, "invalid.yaml"), "not a level");
    expect((await sync(root, "fr")).code).toBe(1);
    expect(await readFile(stateFile, "utf8")).toBe(before);
    expect(await readdir(join(root, "team"))).not.toContain("01-02-middle");
  });
});
