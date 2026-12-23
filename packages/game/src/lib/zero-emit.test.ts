import { references, valleyCompost } from "./reference-scores.js";
import { readFileSync } from "node:fs";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { lintScript, type RunResult } from "@zeroemit/sim";
import { describe, expect, it } from "vitest";
import { evaluateChecks } from "./checks.js";
import { projectCompostStock } from "./compost-stock.js";
import { runLevel } from "./run-level.js";

const path = new URL("../../../../levels/act-05-the-treatment-chain/05-zero-emit-valley.yaml", import.meta.url);
const parsed = parseLevel(readFileSync(path, "utf8"));
if (!parsed.ok) throw Error("Invalid valley challenge");
const level = parsed.level;
const files = Object.fromEntries(levelFiles(level, "solution"));
const solution = files["main.nf"]!;
const starter = Object.fromEntries(levelFiles(level, "starter"))["main.nf"]!;
const machines = starter.replace(/separated = SEPARATE\(oil\)\n\s*separated\.treated/, "DIGEST(oil)");
const mixed = solution.replace("--count 3", "--count 2").replace(
  "absorbed = ABSORB(oil, booms)",
  `DIGEST(oil.filter { meta, _f -> meta.id == 'A03' }).view { meta, _f -> meta.id }
    absorbed = ABSORB(oil.filter { meta, _f -> meta.id != 'A03' }, booms)`,
);

function exercise(code: string, seed = 0) {
  const { result, checks } = runLevel({ code, files, seed, checks: level.checks });
  expect(result.error).toBeNull();
  const score = checks.find((check) => check.kind === "treatment-budget");
  if (!score || score.kind !== "treatment-budget") throw Error("Missing valley check");
  return { result, score };
}

describe("zero emit across the valley", () => {
  it("compares the three working routes without adding a clock to the player's trace", () => {
    const scores = [machines, mixed, solution].map(code => {
      const { result, checks } = runLevel({ code, files, seed: 7, checks: level.checks });
      expect(result.taskSchedules?.every(s => s.events.every(e => e.time === undefined))).toBe(true);
      const budget = checks.find(c => c.kind === "treatment-budget");
      return budget?.kind === "treatment-budget" ? budget.comparison : null;
    });
    expect(scores).toEqual(references[level.id]);
    expect([machines, mixed, solution].map(code =>
      projectCompostStock(level.map.tiles, exercise(code).result) ?? 0
    )).toEqual(valleyCompost);
  });

  it("counts the separator's sludge even below the pollution and spending limits", () => {
    expect(exercise(starter).score).toMatchObject({
      valid: true,
      ok: false,
      covered: 6,
      withinTarget: 6,
      cost: 12,
      residues: 156,
      remaining: 113,
    });
  });

  it("accepts machine, mixed and full recovery routes in any completion order", () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const [code, cost, remaining, compost] of [
        [machines, 6, 125, null],
        [mixed, 12, 125, 54],
        [solution, 14, 131, 69],
      ] as const) {
        const { score, result } = exercise(code, seed);
        expect(score).toMatchObject({
          valid: true,
          ok: true,
          cost,
          remaining,
          residues: 0,
          covered: 6,
          withinTarget: 6,
        });
        expect(projectCompostStock(level.map.tiles, result)).toBe(compost);
      }
    }
  });

  it("keeps all undelivered units on the ledger and charges preparations even when unused", () => {
    const partial = exercise(solution.replace(".collect()", ""));
    expect(partial.score).toMatchObject({ valid: true, ok: false, cost: 14 });
    expect([78, 90, 108]).toContain(partial.score.residues);
    const extra = machines
      .replace("DIGEST(oil)", "batch = BRAID(channel.of('hair_boom'))\n    DIGEST(oil)")
      .replace("--count 3", "--count 9");
    expect(exercise(extra).score).toMatchObject({ ok: false, valid: true, cost: 15, residues: 0 });
  });

  it("rejects copied resource tokens, repeated sites, missing sites and fabricated totals", () => {
    for (const code of [
      solution.replace("COMPOST(soaked, culture)", "COMPOST(soaked, channel.of('culture-1'))"),
      solution.replace("ABSORB(oil, booms)", "ABSORB(oil, channel.of('boom-1', 'boom-2', 'boom-3'))"),
      machines.replace("SIEVE(plastics)", "SIEVE(readings)"),
      machines.replace("DIGEST(oil).view { meta, _f -> meta.id }", ""),
      "workflow { channel.of('compost: 69').view() }",
    ])
      expect(exercise(code).score.ok).toBe(false);
  });

  it("rejects unverified inputs, a forged stock and truncated provenance", () => {
    const { result } = exercise(solution);
    const passes = (observed: RunResult) =>
      evaluateChecks(level.checks, lintScript(solution).script, observed, files).every((check) => check.ok);
    expect(passes({ ...result, trace: { ...result.trace, truncated: true } })).toBe(false);
    expect(
      passes({
        ...result,
        producedFiles: result.producedFiles!.map((file) =>
          file.path.endsWith("/compost.json") ? { ...file, content: file.content.replace("69", "70") } : file,
        ),
      }),
    ).toBe(false);
    expect(
      passes({
        ...result,
        taskDiagnostics: result.taskDiagnostics!.map((task) =>
          task.process === "COMPOST"
            ? { ...task, inputPaths: task.inputPaths!.map(() => "unverified/residue.json") }
            : task,
        ),
      }),
    ).toBe(false);
  });
});
