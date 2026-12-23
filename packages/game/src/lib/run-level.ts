import type { Check, Infrastructure, Launch } from "@zeroemit/levels";
import { lintScript, resolveExecutor, run } from "@zeroemit/sim";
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
  if (infrastructure?.model === "slurm" && request.launch?.profile?.length) {
    // The profiled execution alone cannot distinguish a global override.
    let localByDefault = false;
    try {
      localByDefault = resolveExecutor(files["nextflow.config"] ?? "") === "local";
    } catch {
      // An unsupported or invalid default profile cannot earn certification.
    }
    const events = result.taskSchedules?.flatMap(schedule => schedule.events) ?? [];
    let active = 0, peak = 0, milliseconds = 0, tasks = 0;
    for (const event of events.sort((a, b) => (a.time ?? 0) - (b.time ?? 0) ||
        Number(a.phase === "start") - Number(b.phase === "start"))) {
      active += event.phase === "start" ? 1 : -1;
      peak = Math.max(peak, active);
      milliseconds = Math.max(milliseconds, event.time ?? 0);
      if (event.phase === "finish") tasks++;
    }
    checks.push({ kind: "profile", tasks, peak, seconds: milliseconds / 1000,
      ok: localByDefault && result.status === "success" && result.simulatedExecutor === "slurm" && tasks > 0 });
  }
  return { result, checks };
}
