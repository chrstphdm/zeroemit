/**
 * One `zeroemit watch` cycle on an exercise (docs/05-mode-local.md):
 * `nextflow lint`, then `nextflow run`, then the level's checks on the real
 * output, then `nf-test test`. It stops at the first stage that fails. The
 * tools are injected, so that the cycle is tested without them.
 */
import type { Level } from "@zeroemit/levels";
import { evaluateChecks, type CheckFailure } from "./checks.js";
import type { Lang } from "./i18n.js";
import type { ImageResult } from "./image.js";

export interface LintMessage {
  filename: string;
  startLine: number;
  startColumn: number;
  message: string;
}

export interface CycleTools {
  lint: (dir: string) => Promise<{ errors: LintMessage[]; warnings: LintMessage[] }>;
  /** `nextflow -q run main.nf`: stdout lines with the folder prefix removed. */
  run: (dir: string) => Promise<{ exit: number; stdout: string[]; stderr: string }>;
  test: (dir: string) => Promise<{ exit: number; output: string }>;
  readScript: (dir: string) => Promise<string>;
  /** Builds the stations image if missing (ADR 0013); `onBuild` is called before a build. */
  ensureImage: (onBuild: () => void) => Promise<ImageResult>;
}

export type CycleResult =
  | { stage: "lint"; errors: LintMessage[]; warnings: LintMessage[] }
  | { stage: "run"; warnings: LintMessage[]; exit: number; stdout: string[]; stderr: string }
  | { stage: "checks"; warnings: LintMessage[]; stdout: string[]; failures: CheckFailure[] }
  | { stage: "tests"; warnings: LintMessage[]; stdout: string[]; output: string }
  | { stage: "passed"; warnings: LintMessage[]; stdout: string[] };

export async function runCycle(level: Level, dir: string, tools: CycleTools): Promise<CycleResult> {
  const { errors, warnings } = await tools.lint(dir);
  if (errors.length > 0) return { stage: "lint", errors, warnings };
  const run = await tools.run(dir);
  if (run.exit !== 0) return { stage: "run", warnings, ...run };
  const failures = evaluateChecks(level, await tools.readScript(dir), { exit: run.exit, stdout: run.stdout });
  if (failures.length > 0) return { stage: "checks", warnings, stdout: run.stdout, failures };
  const tested = await tools.test(dir);
  if (tested.exit !== 0) return { stage: "tests", warnings, stdout: run.stdout, output: tested.output };
  return { stage: "passed", warnings, stdout: run.stdout };
}

const T = {
  lint: { fr: "nextflow lint signale des erreurs :", en: "nextflow lint reports errors:" },
  warnings: { fr: "Avertissements de nextflow lint :", en: "nextflow lint warnings:" },
  output: { fr: "Sortie du pipeline :", en: "Pipeline output:" },
  noOutput: { fr: "Sortie du pipeline : (rien)", en: "Pipeline output: (nothing)" },
  run: { fr: "Le pipeline a échoué (code {exit}). Message de Nextflow :", en: "The pipeline failed (exit {exit}). Nextflow says:" },
  checks: { fr: "Le pipeline tourne, mais l'objectif n'est pas atteint :", en: "The pipeline runs, but the goal is not reached:" },
  tests: { fr: "Le pipeline tourne, mais les tests nf-test échouent :", en: "The pipeline runs, but the nf-test tests fail:" },
  passed: { fr: "Objectif atteint, tests verts : exercice réussi !", en: "Goal reached, tests green: exercise passed!" },
};

const where = (m: LintMessage) => `  ${m.filename}:${m.startLine}:${m.startColumn}: ${m.message}`;

export function formatCycle(result: CycleResult, lang: Lang): string[] {
  const out: string[] = [];
  if (result.stage === "lint") {
    out.push(T.lint[lang], ...result.errors.map(where));
    return out;
  }
  if (result.warnings.length > 0) out.push(T.warnings[lang], ...result.warnings.map(where), "");
  if (result.stage === "run") {
    out.push(T.run[lang].replace("{exit}", String(result.exit)), ...result.stderr.trimEnd().split("\n").map((l) => `  ${l}`));
    return out;
  }
  out.push(...(result.stdout.length === 0 ? [T.noOutput[lang]] : [T.output[lang], ...result.stdout.map((l) => `  ${l}`)]), "");
  if (result.stage === "checks") out.push(T.checks[lang], ...result.failures.map((f) => `  ${f.check}: ${f.message[lang]}`));
  else if (result.stage === "tests") out.push(T.tests[lang], ...result.output.trimEnd().split("\n").map((l) => `  ${l}`));
  else out.push(T.passed[lang]);
  return out;
}
