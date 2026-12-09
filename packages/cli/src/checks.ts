/**
 * The `checks` of a level, evaluated on a real run (docs/05-mode-local.md).
 * In local mode, `view` lines are compared with every line of the standard
 * output, like `stdout`: the real Nextflow does not tell `view` and `println` apart.
 */
import type { Level } from "@zeroemit/levels";
import { lintScript } from "@zeroemit/sim";
import type { Text } from "./i18n.js";

export interface RealRun {
  /** Exit status of `nextflow run`. */
  exit: number;
  /** Standard output lines, launch directory prefix removed. */
  stdout: string[];
}

export interface CheckFailure {
  check: string;
  message: Text;
}

/** True when the script calls a method named `name`. */
function callsMethod(node: unknown, name: string): boolean {
  if (Array.isArray(node)) return node.some((n) => callsMethod(n, name));
  if (typeof node !== "object" || node === null) return false;
  const record = node as Record<string, unknown>;
  const method = record["method"] as { kind?: string; value?: unknown } | undefined;
  if (record["kind"] === "call" && method?.kind === "constant" && method.value === name) return true;
  return Object.values(record).some((v) => callsMethod(v, name));
}

/** Compares output lines with the expected ones; null when they match. */
function linesFailure(check: string, lines: string[], unordered: boolean | undefined, stdout: string[]): CheckFailure | null {
  const got = unordered === true ? [...stdout].sort() : stdout;
  const want = unordered === true ? [...lines].sort() : lines;
  if (got.length === want.length && got.every((line, i) => line === want[i])) return null;
  const expected = JSON.stringify(lines);
  const shown = JSON.stringify(stdout);
  return {
    check,
    message: {
      fr: `lignes attendues ${expected}${unordered === true ? " (dans n'importe quel ordre)" : ""}, lignes affichées ${shown}`,
      en: `expected ${expected}${unordered === true ? " (any order)" : ""}, got ${shown}`,
    },
  };
}

export function evaluateChecks(level: Level, script: string, run: RealRun): CheckFailure[] {
  const failures: CheckFailure[] = [];
  for (const check of level.checks) {
    if ("view" in check || "stdout" in check) {
      const [name, { lines, unordered }] = "view" in check ? ["view", check.view] : ["stdout", check.stdout];
      const failure = linesFailure(name, lines, unordered, run.stdout);
      if (failure !== null) failures.push(failure);
    } else if ("uses_operator" in check) {
      if (!callsMethod(lintScript(script).script, check.uses_operator)) {
        failures.push({
          check: "uses_operator",
          message: { fr: `le code n'utilise pas l'opérateur '${check.uses_operator}'`, en: `the code does not use the operator '${check.uses_operator}'` },
        });
      }
    } else if ("exit" in check) {
      const status = run.exit === 0 ? "success" : "error";
      if (status !== check.exit) {
        failures.push({
          check: "exit",
          message: { fr: `le lancement devait finir en ${check.exit}, il finit en ${status}`, en: `expected the run to end in ${check.exit}, got ${status}` },
        });
      }
    } else if ("catches_fault" in check) {
      // Evaluated after the nf-test tests (cycle.ts), not on the run.
    } else {
      failures.push({
        check: Object.keys(check)[0] ?? "?",
        message: { fr: "cette vérification n'est pas encore prise en charge en mode local", en: "this check is not supported in local mode yet" },
      });
    }
  }
  return failures;
}
