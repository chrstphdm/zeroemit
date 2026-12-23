import type { Check, Infrastructure, Launch } from "@zeroemit/levels";
import { lintScript, run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { evaluateChecks } from "./checks.js";

/** Only the worker runs player code. Additional launches reuse the inputs and
 * the seed, never the main launch's options, files produced or replay cursor. */
export function runLevel(request: {
  code: string;
  files: Record<string, string>;
  seed: number;
  checks: readonly Check[];
  launch?: Launch;
  infrastructure?: Infrastructure;
}) {
  const { code, files, seed, infrastructure } = request;
  const execute = (launch?: Launch) => run(code, {
    files, seed, taskExecutor: executeStationTask,
    ...(infrastructure === undefined ? {} : { infrastructure }),
    ...(launch === undefined ? {} : { launch }),
  });
  const result = execute(request.launch);
  const checks = evaluateChecks(request.checks, lintScript(code).script, result, files, execute);
  return { result, checks };
}
