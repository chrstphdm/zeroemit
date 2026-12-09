/**
 * One `zeroemit watch` cycle on an exercise (docs/05-mode-local.md):
 * `nextflow lint`, then `nextflow run`, then the level's checks on the real
 * output, then `nf-test test`, then, for each `catches_fault` check, the
 * tests again with that station out of order: they must fail (ADR 0014).
 * It stops at the first stage that fails. The
 * tools are injected, so that the cycle is tested without them.
 */
import type { Level, Station } from "@zeroemit/levels";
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
  /** `nf-test test`, with ZEROEMIT_FAULTY_STATION set when `faultyStation` is given. */
  test: (dir: string, faultyStation?: Station) => Promise<{ exit: number; output: string }>;
  readScript: (dir: string) => Promise<string>;
  /** Builds the stations image if missing (ADR 0013); `onBuild` is called before a build. */
  ensureImage: (onBuild: () => void) => Promise<ImageResult>;
}

export type CycleResult =
  | { stage: "lint"; errors: LintMessage[]; warnings: LintMessage[] }
  | { stage: "run"; warnings: LintMessage[]; exit: number; stdout: string[]; stderr: string }
  | { stage: "checks"; warnings: LintMessage[]; stdout: string[]; failures: CheckFailure[] }
  | { stage: "tests"; warnings: LintMessage[]; stdout: string[]; output: string }
  | { stage: "fault"; warnings: LintMessage[]; stdout: string[]; station: Station }
  | { stage: "passed"; warnings: LintMessage[]; stdout: string[]; caught: Station[] };

export async function runCycle(level: Level, dir: string, tools: CycleTools): Promise<CycleResult> {
  const { errors, warnings } = await tools.lint(dir);
  if (errors.length > 0) return { stage: "lint", errors, warnings };
  const run = await tools.run(dir);
  if (run.exit !== 0) return { stage: "run", warnings, ...run };
  const failures = evaluateChecks(level, await tools.readScript(dir), { exit: run.exit, stdout: run.stdout });
  if (failures.length > 0) return { stage: "checks", warnings, stdout: run.stdout, failures };
  const tested = await tools.test(dir);
  if (tested.exit !== 0) return { stage: "tests", warnings, stdout: run.stdout, output: tested.output };
  const caught: Station[] = [];
  for (const check of level.checks) {
    if (!("catches_fault" in check)) continue;
    const station = check.catches_fault;
    if ((await tools.test(dir, station)).exit === 0) return { stage: "fault", warnings, stdout: run.stdout, station };
    caught.push(station);
  }
  return { stage: "passed", warnings, stdout: run.stdout, caught };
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
  caught: { fr: "Tes tests ont détecté la panne : {station} ne retirait plus rien.", en: "Your tests caught the fault: {station} removed nothing." },
  fault: {
    fr: "Les tests passent, mais ils passent aussi quand {station} est en panne (il ne retire plus rien) : ils ne certifient donc rien. Vérifie ce que la station produit, pas seulement que tout a réussi.",
    en: "The tests pass, but they also pass when {station} is out of order (it removes nothing): so they certify nothing. Check what the station produces, not only that everything succeeded.",
  },
};

/** Station names of the glossary (docs/02-univers.md), with their article. */
const STATION_NAMES: Record<Station, { fr: string; en: string }> = {
  sieve: { fr: "le tamis", en: "the sieve" },
  separator: { fr: "le séparateur", en: "the separator" },
  filter: { fr: "le filtre à charbon", en: "the carbon filter" },
  extractor: { fr: "l'extracteur", en: "the extractor" },
  digester: { fr: "le digesteur", en: "the digester" },
  incinerator: { fr: "l'incinérateur", en: "the incinerator" },
};

/** Removes the terminal escape codes (colours, bold) that nf-test writes even when its output is not a terminal. */
export function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "");
}

/** Indented lines of a tool's output, without escape codes. */
const indented = (text: string) => stripAnsi(text).trimEnd().split("\n").map((l) => `  ${l}`);

const where = (m: LintMessage) => `  ${m.filename}:${m.startLine}:${m.startColumn}: ${m.message}`;

export function formatCycle(result: CycleResult, lang: Lang): string[] {
  const out: string[] = [];
  if (result.stage === "lint") {
    out.push(T.lint[lang], ...result.errors.map(where));
    return out;
  }
  if (result.warnings.length > 0) out.push(T.warnings[lang], ...result.warnings.map(where), "");
  if (result.stage === "run") {
    out.push(T.run[lang].replace("{exit}", String(result.exit)), ...indented(result.stderr));
    return out;
  }
  out.push(...(result.stdout.length === 0 ? [T.noOutput[lang]] : [T.output[lang], ...result.stdout.map((l) => `  ${l}`)]), "");
  if (result.stage === "checks") out.push(T.checks[lang], ...result.failures.map((f) => `  ${f.check}: ${f.message[lang]}`));
  else if (result.stage === "tests") out.push(T.tests[lang], ...indented(result.output));
  else if (result.stage === "fault") out.push(T.fault[lang].replace("{station}", STATION_NAMES[result.station][lang]));
  else {
    for (const station of result.caught) out.push(T.caught[lang].replace("{station}", STATION_NAMES[station][lang]));
    out.push(T.passed[lang]);
  }
  return out;
}
