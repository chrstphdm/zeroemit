/**
 * The `checks` of a level, evaluated on a simulator run. The result keeps
 * every check, passed or not, with a line-by-line comparison for the output
 * checks, so the screen can say exactly what is missing.
 */
import { checkQueueWindow, checkTaskRetry, checkTaskRequest, compareTaskOutputs, checkTaskConcurrency, checkTaskResources, checkSharedResource, checkTaskLink, type Check, type Launch, type Tile } from "@zeroemit/levels";
import { assessTreatmentBudget, type BudgetResult } from "@zeroemit/stations";
import { checkPractice, type PracticeReplay } from "./lesson-practice.js";
import type { Score } from "./competition.js";
import { hasPreparedCulture } from "./compost-lineage.js";
import type { Ast, RunResult } from "@zeroemit/sim";

export type LineMark = { want: string; ok: boolean; got: string | null };

export type CheckResult =
  | { kind: "practice"; ok: boolean }
  | { kind: "profile"; ok: boolean; tasks: number; peak: number; seconds: number; coreSeconds?: number }
  | { kind: "lines"; source: "stdout" | "view"; unordered: boolean; ok: boolean; lines: LineMark[]; extra: number }
  | { kind: "uses"; op: string; negated: boolean; ok: boolean }
  | { kind: "launch-view"; ok: boolean }
  | { kind: "exit"; want: "success" | "error"; ok: boolean }
  | { kind: "queue-window"; ok: boolean; configured: number | null | undefined }
  | { kind: "task-retry"; attempts: number; ok: boolean }
  | { kind: "task-request"; matched: number; total: number; ok: boolean }
  | { kind: "task-outputs"; name: string; matched: number; expected: number; actual: number; ok: boolean }
  | { kind: "task-concurrency"; peak: number; completed: number; limit: number | null; ok: boolean }
  | { kind: "task-resources"; prepared: number; consumed: number; ok: boolean }
  | { kind: "shared-resource"; prepared: number; applied: number; ok: boolean }
  | ({ kind: "treatment-budget"; comparison?: Score } & BudgetResult)
  | { kind: "task-link"; linked:number; expected:number; ok:boolean }
  | { kind: "unsupported"; name: string; ok: false };

/** True when the script calls a method named `name` (same walk as the CLI). */
export function callsMethod(node: unknown, name: string): boolean {
  if (Array.isArray(node)) return node.some((n) => callsMethod(n, name));
  if (typeof node !== "object" || node === null) return false;
  const record = node as Record<string, unknown>;
  const method = record["method"] as { kind?: string; value?: unknown } | undefined;
  if (record["kind"] === "call" && method?.kind === "constant" && method.value === name) return true;
  return Object.values(record).some((v) => callsMethod(v, name));
}

/** Compares printed lines with the expected ones, line by line. */
export function compareLines(want: readonly string[], got: readonly string[], unordered: boolean): { ok: boolean; lines: LineMark[]; extra: number } {
  if (!unordered) {
    const lines = want.map((w, i) => {
      const g = got[i] ?? null;
      return { want: w, ok: g === w, got: g };
    });
    const extra = Math.max(0, got.length - want.length);
    return { ok: extra === 0 && lines.every((l) => l.ok), lines, extra };
  }
  const pool = [...got];
  const lines = want.map((w) => {
    const at = pool.indexOf(w);
    if (at >= 0) pool.splice(at, 1);
    return { want: w, ok: at >= 0, got: at >= 0 ? w : null };
  });
  return { ok: pool.length === 0 && lines.every((l) => l.ok), lines, extra: pool.length };
}

/**
 * Evaluates the checks. `script` is the parsed AST of the player's code
 * (null when it does not parse).
 */
export function evaluateChecks(
  checks: readonly Check[],
  script: Ast.ScriptNode | null,
  run: RunResult,
  initialFiles: Readonly<Record<string, string>> = {},
  replay?: (launch?: Launch, extra?: Tile) => RunResult,
  practice?: PracticeReplay,
): CheckResult[] {
  return checks.map((check): CheckResult => {
    if ("practice" in check) {
      return { kind: "practice", ok: checkPractice(check.practice.id, script, run, initialFiles, practice) };
    }
    if ("launch_view" in check) {
      const { launch, lines, unordered } = check.launch_view;
      const variant = run.status === "success" ? replay?.(launch, check.launch_view.extra_tile) : undefined;
      const ok = variant?.status === "success" && compareLines(lines, variant.viewLines, unordered === true).ok;
      return { kind: "launch-view", ok };
    }
    if ("stdout" in check || "view" in check) {
      const [source, spec, got] = "stdout" in check ? (["stdout", check.stdout, run.stdout] as const) : (["view", check.view, run.viewLines] as const);
      const unordered = spec.unordered === true;
      return { kind: "lines", source, unordered, ...compareLines(spec.lines, got, unordered) };
    }
    if ("queue_window" in check) {
      const ok = run.status === "success" && run.simulatedExecutor === "slurm" &&
        checkQueueWindow(check.queue_window, run.simulatedQueueSize, run.taskSchedules ?? []);
      return { kind: "queue-window", ok, configured: run.simulatedExecutor === "slurm" ? run.simulatedQueueSize ?? null : undefined };
    }
    if ("task_retry" in check) {
      const match = checkTaskRetry(check.task_retry, run.taskSchedules ?? []);
      return { kind: "task-retry", ...match, ok: run.status === "success" && match.ok };
    }
    if ("task_request" in check) {
      const match = checkTaskRequest(check.task_request, run.taskSchedules ?? []);
      return { kind: "task-request", ...match, ok: run.status === "success" && match.ok };
    }
    if ("task_link" in check) {
      const match=checkTaskLink(check.task_link,run.producedFiles??[],run.trace);
      return {kind:"task-link",...match,ok:run.status==="success"&&match.ok};
    }
    if ("treatment_budget" in check) {
      const score=assessTreatmentBudget(check.treatment_budget,initialFiles,run.taskDiagnostics??[],run.producedFiles??[]);
      const provenance=score.boom===undefined||checkTaskResources(score.boom,run.producedFiles??[],run.trace).ok;
      const culture=!check.treatment_budget.zero_emit||hasPreparedCulture(run);
      return {kind:"treatment-budget",...score,valid:score.valid&&provenance&&culture,ok:run.status==="success"&&score.ok&&provenance&&culture};
    }
    if ("shared_resource" in check) {
      const match=checkSharedResource(check.shared_resource,run.producedFiles??[],run.trace);
      return {kind:"shared-resource",...match,ok:run.status==="success"&&match.ok};
    }
    if ("task_resources" in check) {
      const match=checkTaskResources(check.task_resources,run.producedFiles??[],run.trace);
      return {kind:"task-resources",...match,ok:run.status==="success"&&match.ok};
    }
    if ("task_concurrency" in check) {
      const match=checkTaskConcurrency(check.task_concurrency,run.taskSchedules??[]);
      return {kind:"task-concurrency",...match,ok:run.status==="success"&&match.ok};
    }
    if ("task_outputs" in check) {
      const match = compareTaskOutputs(check.task_outputs, run.producedFiles ?? []);
      return { kind: "task-outputs", name: check.task_outputs.name, ...match, ok: run.status === "success" && match.ok };
    }
    if ("uses_operator" in check) return { kind: "uses", op: check.uses_operator, negated: false, ok: callsMethod(script, check.uses_operator) };
    if ("not_uses" in check) return { kind: "uses", op: check.not_uses, negated: true, ok: script !== null && !callsMethod(script, check.not_uses) };
    if ("exit" in check) return { kind: "exit", want: check.exit, ok: run.status === check.exit };
    return { kind: "unsupported", name: Object.keys(check)[0] ?? "?", ok: false };
  });
}

/**
 * Index of the first character where `got` stops matching `want`, so the
 * screen can underline it: `got.length` when `got` is a strict prefix of
 * `want` (the line stops short), -1 when the lines are equal.
 */
export function firstDiff(want: string, got: string): number {
  if (want === got) return -1;
  const a = [...want];
  const b = [...got];
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return b.slice(0, i).join("").length;
}

/** Tile ids (one zone letter, two digits) named in a printed line, in order. */
export function tilesNamed(line: string, known: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const match of line.matchAll(/(?<![A-Za-z0-9])[A-Z][0-9]{2}(?![0-9])/g)) {
    if (known.has(match[0]) && !out.includes(match[0])) out.push(match[0]);
  }
  return out;
}
