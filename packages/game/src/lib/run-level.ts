import type { Check, Infrastructure, Launch } from "@zeroemit/levels";
import { lintScript, resolveConfig, resolveExecutor, run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { challengeHost, treatmentScore } from "./competition.js";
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
  const budget = checks.find(c => c.kind === "treatment-budget");
  if (budget?.kind === "treatment-budget" && budget.ok && !infrastructure && checks.every(c => c.ok)) {
    // The comparison has its own clock and fixed seed. Do not change the
    // level's original execution, trace, proof or console (ADR 0029).
    const timed = run(code, { files, seed: 0, taskExecutor: executeStationTask, infrastructure: challengeHost,
      ...(request.launch === undefined ? {} : { launch: request.launch }) });
    const observed = evaluateChecks(request.checks, lintScript(code).script, timed, files);
    const measured = observed.find(c => c.kind === "treatment-budget");
    if (measured?.kind === "treatment-budget" && observed.every(c => c.ok) &&
        measured.cost === budget.cost && measured.residues === budget.residues && measured.removed === budget.removed) {
      const score = treatmentScore(timed, measured);
      if (score) budget.comparison = score;
    }
  }
  if (infrastructure?.model === "slurm" && request.launch?.profile?.length) {
    // The profiled execution alone cannot distinguish a global override.
    let localByDefault = false;
    try {
      const config = files["nextflow.config"] ?? "";
      const outsideProfile = request.checks.some(c => "task_request" in c) &&
        resolveConfig(config).some(line => /^process\..*\b(cpus|memory|time|queue) = /.test(line));
      localByDefault = resolveExecutor(config) === "local" && !outsideProfile;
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
