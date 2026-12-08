import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { hint, init, listInput, reset } from "./commands.js";
import { localLevel, makePack } from "./fixtures.test-support.js";
import { findWorkspace, targetExercise } from "./state.js";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function workspaceWithTeamPack() {
  const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
  dirs.push(cwd);
  const team = await makePack("team", dirs, { "a.yaml": localLevel("layout", 1, 1, "L'arborescence"), "b.yaml": localLevel("modules", 1, 2, "Les modules") });
  const result = await init(cwd, "play", [team], "fr");
  return { cwd, team, result, root: join(cwd, "play") };
}

describe("zeroemit init", () => {
  it("writes every local exercise of the game and of the packs, with the station command and the state", async () => {
    const { result, root, team } = await workspaceWithTeamPack();
    expect(result.code).toBe(0);
    expect(result.out[1]).toMatch(/^Pour commencer : cd play\/zeroemit\/06-01-first-real-run, lis README.md/);
    const ws = await findWorkspace(root);
    expect(ws?.state.packs).toEqual([team]);
    expect(Object.keys(ws!.state.exercises).slice(-2)).toEqual(["team/layout", "team/modules"]);
    const exercise = join(root, "team/01-02-modules");
    for (const file of ["main.nf", "README.md", "map/tiles/A01.json", "tests/main.nf.test", "bin/station", "bin/.station/main.js"]) {
      await expect(stat(join(exercise, file))).resolves.toBeTruthy();
    }
    expect((await stat(join(exercise, "bin/station"))).mode & 0o111).not.toBe(0);
    expect(await readFile(join(exercise, "README.md"), "utf8")).toMatch(/^# Les modules\n/);
  });

  it("gives a working station command (needs Node, as in the devcontainer)", async () => {
    const { root } = await workspaceWithTeamPack();
    const exercise = join(root, "team/01-01-layout");
    execFileSync(join(exercise, "bin/station"), ["separator", "--in", "map/tiles/A01.json", "--out", "out.json", "--residue", "sludge.json"], { cwd: exercise });
    expect(JSON.parse(await readFile(join(exercise, "out.json"), "utf8")).pollutants).toEqual({ oil: 9 });
  });

  it("refuses a folder that is not empty", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
    dirs.push(cwd);
    await mkdir(join(cwd, "play"));
    await writeFile(join(cwd, "play", "notes.txt"), "mine");
    const result = await init(cwd, "play", [], "en");
    expect(result).toMatchObject({ code: 1, err: [`zeroemit: ${join(cwd, "play")} already exists and is not empty.`] });
  });
});

describe("zeroemit hint and reset", () => {
  it("shows the hints of the exercise of the current folder one by one, up to the last", async () => {
    const { root } = await workspaceWithTeamPack();
    const inside = join(root, "team/01-02-modules/tests");
    const shown = [];
    for (let i = 0; i < 4; i++) shown.push((await hint(inside, "fr")).out[0]);
    expect(shown).toEqual([
      "Les modules — Indice 1/3",
      "Les modules — Indice 2/3",
      "Les modules — Indice 3/3 (dernier indice)",
      "Les modules — Indice 3/3 (dernier indice)",
    ]);
    const ws = await findWorkspace(root);
    expect(ws?.state.exercises["team/modules"]?.hints).toBe(3);
    expect(ws?.state.exercises["team/layout"]?.hints).toBe(0);
  });

  it("works on the current exercise from the workspace root", async () => {
    const { root } = await workspaceWithTeamPack();
    const ws = (await findWorkspace(root))!;
    expect(targetExercise(ws, root)).toBe("zeroemit/first-real-run");
  });

  it("restores the starting code and leaves other files alone", async () => {
    const { root } = await workspaceWithTeamPack();
    const exercise = join(root, "team/01-01-layout");
    const starter = await readFile(join(exercise, "main.nf"), "utf8");
    await writeFile(join(exercise, "main.nf"), "broken");
    await writeFile(join(exercise, "notes.txt"), "mine");
    const result = await reset(exercise, "en");
    expect(result.out[0]).toMatch(/^team\/01-01-layout: starting code restored \(\d+ files\)\.$/);
    expect(await readFile(join(exercise, "main.nf"), "utf8")).toBe(starter);
    expect(await readFile(join(exercise, "notes.txt"), "utf8")).toBe("mine");
  });

  it("asks for init outside a workspace", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
    dirs.push(cwd);
    expect(await hint(cwd, "en")).toMatchObject({ code: 1, err: ["zeroemit: this folder is not an exercise folder. Run 'zeroemit init' first."] });
  });

  it("lists with the workspace's packs and state", async () => {
    const { root } = await workspaceWithTeamPack();
    const { input, errors } = await listInput(root, []);
    expect(errors).toEqual([]);
    expect(input.packs.map((p) => p.pack?.id)).toEqual(["zeroemit", "team"]);
    expect(input.state?.exercises["team/layout"]?.done).toBe(false);
  });
});
