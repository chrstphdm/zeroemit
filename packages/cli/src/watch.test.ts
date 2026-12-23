import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { init, watch } from "./commands.js";
import { formatCycle, runCycle, type CycleTools } from "./cycle.js";
import type { ImageStatus } from "./image.js";
import { localLevel, makePack } from "./fixtures.test-support.js";
import { findWorkspace, saveState } from "./state.js";
import { ignored } from "./watch.js";
import { parseLevel } from "@zeroemit/levels";
import { readFile } from "node:fs/promises";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

const parsed = parseLevel(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
if (!parsed.ok) throw new Error("invalid example");
const level = parsed.level;
const good = ["[A01, sand, map/tiles/A01.json]", "[A02, clay, map/tiles/A02.json]", "[B01, sand, map/tiles/B01.json]"];

/** Fake tools: each stage's result is given; `calls` records what ran. */
function tools(
  over: Partial<{ lintErrors: number; runExit: number; stdout: string[]; testExit: number; faultExit: number; image: ImageStatus }> = {},
  calls: string[] = [],
): CycleTools {
  const message = { filename: "main.nf", startLine: 3, startColumn: 5, message: "`x` is not defined" };
  return {
    lint: async () => (calls.push("lint"), { errors: Array(over.lintErrors ?? 0).fill(message), warnings: [] }),
    run: async () => (calls.push("run"), { exit: over.runExit ?? 0, stdout: over.stdout ?? good, stderr: "ERROR ~ boom" }),
    test: async (_dir, faulty) =>
      faulty === undefined
        ? (calls.push("test"), { exit: over.testExit ?? 0, output: "FAILURE: 1 test failed" })
        : (calls.push(`test ${faulty}`), { exit: over.faultExit ?? 1, output: "" }),
    readScript: async () => level.solution as string,
    ensureImage: async (onBuild) => {
      calls.push("image");
      if (over.image === "built") onBuild();
      return { status: over.image ?? "present", output: "docker: build failed" };
    },
  };
}

describe("a watch cycle", () => {
  it("stops at the first failing stage", async () => {
    const calls: string[] = [];
    expect((await runCycle(level, "/x", tools({ lintErrors: 1 }, calls))).stage).toBe("lint");
    expect(calls).toEqual(["lint"]);
    expect((await runCycle(level, "/x", tools({ runExit: 1 }))).stage).toBe("run");
    expect((await runCycle(level, "/x", tools({ stdout: [] }))).stage).toBe("checks");
    expect((await runCycle(level, "/x", tools({ testExit: 1 }))).stage).toBe("tests");
    const all: string[] = [];
    expect((await runCycle(level, "/x", tools({}, all))).stage).toBe("passed");
    expect(all).toEqual(["lint", "run", "test"]);
  });

  it("explains each outcome in the player's language", async () => {
    expect(formatCycle(await runCycle(level, "/x", tools({ lintErrors: 1 })), "fr")).toEqual([
      "nextflow lint signale des erreurs :",
      "  main.nf:3:5: `x` is not defined",
    ]);
    expect(formatCycle(await runCycle(level, "/x", tools({ runExit: 1 })), "en")).toEqual(["The pipeline failed (exit 1). Nextflow says:", "  ERROR ~ boom"]);
    expect(formatCycle(await runCycle(level, "/x", tools({ testExit: 1 })), "fr").slice(-2)).toEqual([
      "Le pipeline tourne, mais les tests nf-test échouent :",
      "  FAILURE: 1 test failed",
    ]);
    expect(formatCycle(await runCycle(level, "/x", tools()), "fr").at(-1)).toBe("Objectif atteint, tests verts : exercice réussi !");
  });

  it("removes the colour codes of nf-test from its output", () => {
    const output = "\u001b[1m\u001b[31mFAILURE: \u001b[0m\u001b[0mExecuted 1 tests\n  \u001b[31mAssertion failed\u001b[0m\n";
    expect(formatCycle({ stage: "tests", warnings: [], stdout: [], output }, "en").slice(-2)).toEqual(["  FAILURE: Executed 1 tests", "    Assertion failed"]);
  });

  it("reruns the tests with each faulty station of catches_fault (ADR 0014)", async () => {
    const certify = { ...level, checks: [...level.checks, { catches_fault: "separator" as const }] };
    const calls: string[] = [];
    const caught = await runCycle(certify, "/x", tools({}, calls));
    expect(calls).toEqual(["lint", "run", "test", "test separator"]);
    expect(formatCycle(caught, "fr").slice(-2)).toEqual([
      "Tes tests ont détecté la panne : le séparateur ne retirait plus rien.",
      "Objectif atteint, tests verts : exercice réussi !",
    ]);
    const missed = await runCycle(certify, "/x", tools({ faultExit: 0 }));
    expect(missed.stage).toBe("fault");
    expect(formatCycle(missed, "en").at(-1)).toMatch(/^The tests pass, but they also pass when the separator is out of order/);
  });

  it("ignores what the tools write", () => {
    for (const path of ["work/ab/cd/.command.sh", ".nextflow.log", ".nf-test/tests/x/meta", "bin/.station/main.js", "tests/.hidden"]) {
      expect(ignored(path), path).toBe(true);
    }
    for (const path of ["main.nf", "nextflow.config", "tests/main.nf.test", "modules/separate.nf"]) expect(ignored(path), path).toBe(false);
  });
});

describe("zeroemit watch --once", () => {
  it.each(["fr", "en"] as const)("shows the %s debrief only after all checks pass", async (lang) => {
    const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
    dirs.push(cwd);
    const yaml = `${localLevel("survey", 1, 1, "Relevé")}debrief:\n  fr: |\n    La mousse est revenue.\n  en: |\n    The foam is back.\n`;
    const team = await makePack("team", dirs, { "a.yaml": yaml });
    await init(cwd, "play", [team], lang);
    const exercise = join(cwd, "play", "team/01-01-survey");
    const printed: string[] = [];
    const print = (lines: string[]) => printed.push(...lines);

    expect((await watch(exercise, lang, true, tools({ testExit: 1 }), print)).code).toBe(1);
    expect(printed.join("\n")).not.toMatch(/mousse|foam/);

    printed.length = 0;
    expect((await watch(exercise, lang, true, tools(), print)).code).toBe(0);
    expect(printed.slice(-4)).toEqual([
      "",
      lang === "fr" ? "La mousse est revenue." : "The foam is back.",
      "",
      lang === "fr" ? "Il reste des exercices locaux. Retrouve-les avec « zeroemit list »." : "Some local exercises remain. Run 'zeroemit list' to find them.",
    ]);

    const workspace = (await findWorkspace(exercise))!;
    for (const entry of Object.values(workspace.state.exercises)) entry.done = true;
    workspace.state.exercises["team/survey"]!.done = false;
    await saveState(workspace);
    expect((await watch(exercise, lang, true, tools(), print)).code).toBe(0);
    expect(printed.at(-1)).toBe(lang === "fr" ? "Tous les exercices locaux installés sont terminés. Bravo !" : "All installed local exercises are complete. Well done!");
  });

  it("marks a passed exercise done and points to the next one", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
    dirs.push(cwd);
    const team = await makePack("team", dirs, { "a.yaml": localLevel("layout", 1, 1, "L'arborescence"), "b.yaml": localLevel("modules", 1, 2, "Les modules") });
    await init(cwd, "play", [team], "fr");
    const exercise = join(cwd, "play", "team/01-01-layout");
    const printed: string[] = [];
    expect((await watch(exercise, "fr", true, tools({ stdout: [] }), (l) => printed.push(...l))).code).toBe(1);
    expect((await findWorkspace(exercise))?.state.exercises["team/layout"]?.done).toBe(false);

    printed.length = 0;
    expect((await watch(exercise, "fr", true, tools(), (l) => printed.push(...l))).code).toBe(0);
    expect((await findWorkspace(exercise))?.state.exercises["team/layout"]?.done).toBe(true);
    expect(printed[0]).toBe("── L'arborescence (team/01-01-layout) ──");
    expect(printed.slice(-3, -1)).toEqual(["Objectif atteint, tests verts : exercice réussi !", ""]);
    expect(printed.at(-1)).toMatch(/^Exercice local suivant : Les modules\. Va dans .*team\/01-02-modules et relance « zeroemit watch »\.$/);
  });
});

describe("zeroemit watch on an exercise whose stations run in a container", () => {
  async function containerExercise(): Promise<string> {
    const cwd = await mkdtemp(join(tmpdir(), "zeroemit-ws-"));
    dirs.push(cwd);
    const yaml = `${localLevel("sealed", 1, 1, "Le kit scellé")}environment:\n  station: container\n`;
    const team = await makePack("team", dirs, { "a.yaml": yaml });
    await init(cwd, "play", [team], "fr");
    return join(cwd, "play", "team/01-01-sealed");
  }

  it("has no bin/station, which would hide the image's command", async () => {
    const exercise = await containerExercise();
    await expect(readFile(join(exercise, "bin/station"), "utf8")).rejects.toThrow();
    expect(await readFile(join(exercise, "main.nf"), "utf8")).toContain("workflow");
  });

  it("builds the stations image first, then runs the cycle", async () => {
    const exercise = await containerExercise();
    const calls: string[] = [];
    const printed: string[] = [];
    expect((await watch(exercise, "fr", true, tools({ image: "built" }, calls), (l) => printed.push(...l))).code).toBe(0);
    expect(calls).toEqual(["image", "lint", "run", "test"]);
    expect(printed[0]).toMatch(/^Construction de l'image des stations localhost\/zeroemit-stations:\d+/);
    expect(printed[1]).toMatch(/^Image localhost\/zeroemit-stations:\d+ construite\.$/);
  });

  it("stops with an explanation without Docker or when the build fails", async () => {
    const exercise = await containerExercise();
    const noDocker = await watch(exercise, "en", true, tools({ image: "no-docker" }), () => {});
    expect(noDocker).toEqual({ code: 1, out: [], err: [expect.stringMatching(/^This exercise runs the stations in a container: it needs Docker/)] });
    const failed = await watch(exercise, "fr", true, tools({ image: "failed" }), () => {});
    expect(failed.err).toEqual([expect.stringMatching(/^La construction de l'image .* a échoué :$/), "docker: build failed"]);
  });
});
