import { checkTaskResources, levelFiles, type Level } from "@zeroemit/levels";
import { run, type RunResult } from "@zeroemit/sim";
import { assessTreatmentBudget, executeStationTask, type BudgetResult } from "@zeroemit/stations";

export type Score = { depollution: number; wallTime: number; cost: number; residue: number };
export const challengeHost = { model: "local", cpus: 4, memory: "8 GB" } as const;

/** A game clock, in simulated seconds. Use the same admission policy on both sides. */
export function treatmentScore(result: RunResult, budget: BudgetResult): Score | null {
  if (!budget.ok || result.status !== "success" || result.trace.truncated) return null;
  const times = result.taskSchedules?.flatMap(s => s.events.flatMap(e =>
    e.phase === "finish" && e.time !== undefined ? [e.time] : [])) ?? [];
  if (!times.length || times.length !== result.taskDiagnostics?.length) return null;
  const total = budget.removed + budget.remaining;
  if (!total) return null;
  return { depollution: 100 * budget.removed / total, wallTime: Math.max(...times) / 1000,
    cost: budget.cost, residue: budget.residues };
}

/** Keep the three treatment options feasible on every variant. Vary identifiers
 * as well as readings so a pipeline naming the public files cannot certify. */
export function variation(level: Level, seed: number): Level {
  let state = seed >>> 0;
  const next = (size: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * size);
  };
  const labels = Array.from({ length: 96 }, (_, i) => "A" + String(i + 4).padStart(2, "0"));
  const tiles = level.map.tiles.map(t => {
    const tile = labels.splice(next(labels.length), 1)[0]!;
    const pollutants = { ...t.pollutants };
    for (const key of Object.keys(pollutants) as Array<keyof typeof pollutants>) {
      pollutants[key] = key === "forever" ? 5 + next(11) : 75 + next(26);
    }
    return { ...t, tile, pollutants };
  });
  return { ...level, map: { ...level.map, tiles } };
}

/** Entry point for the isolated replay only. The public map must pass but
 * contributes no points to the mean of the independently seeded variants. */
export function replayTreatment(level: Level, code: string, seeds: readonly number[]): Score | null {
  if (level.id !== "choose-treatment" || !seeds.length || seeds.length > 16 ||
      new Set(seeds).size !== seeds.length || !seeds.every(n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff)) return null;
  const rule = level.checks.find(c => "treatment_budget" in c);
  if (!rule || level.checks.length !== 2 || !level.checks.some(c => "exit" in c && c.exit === "success")) return null;
  const sum: Score = { depollution: 0, wallTime: 0, cost: 0, residue: 0 };
  for (const seed of [null, ...seeds]) {
    const sample = seed === null ? level : variation(level, seed);
    const files = Object.fromEntries(levelFiles(sample, "starter"));
    delete files["main.nf"];
    let tasks = 0;
    const result = run(code, { files, seed: seed ?? 0, infrastructure: challengeHost, taskExecutor(request) {
      if (++tasks > 4) return { kind: "unsupported", message: "Challenge task limit" };
      return executeStationTask(request);
    } });
    const output = result.producedFiles ?? [];
    const budget = assessTreatmentBudget(rule.treatment_budget, files, result.taskDiagnostics ?? [], output);
    if (budget.boom && !checkTaskResources(budget.boom, output, result.trace).ok) return null;
    const score = treatmentScore(result, budget);
    if (!score || tasks > 4 || score.wallTime > 4) return null;
    if (seed !== null) for (const axis of Object.keys(sum) as Array<keyof Score>) sum[axis] += score[axis];
  }
  for (const axis of Object.keys(sum) as Array<keyof Score>) sum[axis] /= seeds.length;
  return sum;
}
