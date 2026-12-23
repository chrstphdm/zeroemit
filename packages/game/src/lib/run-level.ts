import { TILES_DIR, tileJson, type Tile, queueCpuMilliseconds, queueMetrics, type Check, type Infrastructure, type Launch } from "@zeroemit/levels";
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
  const simulate = (source: string, inputs: Record<string, string>, launch?: Launch) => run(source, {
    files: inputs,
    seed, taskExecutor: executeStationTask,
    ...(infrastructure === undefined ? {} : { infrastructure }),
    ...(launch === undefined ? {} : { launch }),
  });
  const execute = (launch?: Launch, extra?: Tile) => simulate(code,
    extra ? { ...files, [`${TILES_DIR}/${extra.tile}.json`]: tileJson(extra) } : files, launch);
  const result = execute(request.launch);
  const checks = evaluateChecks(request.checks, lintScript(code).script, result, files, execute, {
    code, execute: (source, inputs) => simulate(source, inputs, request.launch),
  });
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
    const window = request.checks.find(c => "queue_window" in c)?.queue_window;
    let localByDefault = false;
    try {
      const config = files["nextflow.config"] ?? "";
      const defaults = resolveConfig(config);
      const needsResources = window?.max_cpu_ms !== undefined || request.checks.some(c => "task_request" in c);
      const outsideProfile = (needsResources &&
        defaults.some(line => /^process\..*\b(cpus|memory|time|queue) = /.test(line))) ||
        (window !== undefined && defaults.some(line => line.startsWith("executor.queueSize = ")));
      localByDefault = resolveExecutor(config) === "local" && !outsideProfile;
    } catch {
      // An unsupported or invalid default profile cannot earn certification.
    }
    const { tasks, peak, milliseconds } = queueMetrics(result.taskSchedules ?? []);
    const cost = window?.max_cpu_ms !== undefined
      ? queueCpuMilliseconds(result.taskSchedules ?? []) : null;
    checks.push({ kind: "profile", tasks, peak, seconds: milliseconds / 1000,
      ...(cost === null ? {} : { coreSeconds: cost / 1000 }),
      ok: localByDefault && result.status === "success" && result.simulatedExecutor === "slurm" && tasks > 0 });
  }
  return { result, checks };
}
