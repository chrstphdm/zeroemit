/**
 * Conformance: the simulator must print what the real Nextflow printed
 * (conformance/runs.json, recorded by conformance/record-runs.ts), for 20
 * seeds. A case whose main.nf starts with `// conformance: unordered` is
 * compared as a multiset: Nextflow does not guarantee the order of its lines.
 * A case that fails in Nextflow (non-zero exit) must fail in the simulator with a script error.
 * Browser levels also run their solution against their own checks.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { checkQueueWindow, compareTaskOutputs, checkTaskConcurrency, checkTaskRequest, checkTaskRetry, checkTaskResources, checkSharedResource, checkTaskLink, levelFiles, parseLevel, type Level } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { archivedLevels, levelPath } from "../../../conformance/archived-levels.ts";
import { lintScript } from "./lint.js";
import { executeStationTask, assessTreatmentBudget } from "../../stations/dist/index.js";
import { resolveConfig, resolveScope } from "./config/resolve.js";
import { processSettings } from "./config/process.js";
import type { TaskExecutor } from "./runtime/path-process.js";
import { run, type RunResult } from "./run.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const recorded = JSON.parse(readFileSync(join(root, "conformance/runs.json"), "utf8")) as {
  nextflow: string;
  runs: Record<string, {
    exit: number;
    stdout: string[];
    controlledRetry?: { attempt: number; memory: number }[];
    slurmConfig?: {
      withoutProfile: string[];
      withProfile: string[];
      taskSettings?: { cpus: number; memory: number; time: number; queue: string };
    };
  }>;
};
const SEEDS = Array.from({ length: 20 }, (_, i) => i);

/**
 * Each case runs the whole script 20 times, and `run` parses it every time. A script with `take:` or
 * `emit:` makes the SLL pass of the parser fail and fall back to the full LL pass (measured: about
 * 100 ms a parse instead of a few, so a named-workflow case takes 3 to 5 s alone and more on a loaded
 * CI machine). The default 5 s of vitest then fails the job for a reason that is not a bug. The
 * margin is deliberate; it is no excuse to leave a real hang unnoticed (a hang takes minutes).
 */
const CASE_TIMEOUT_MS = 30_000;
const UNORDERED = "// conformance: unordered";

function caseFiles(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const path = join(dir, file);
    if (statSync(path).isFile()) files[relative(dir, path).split("\\").join("/")] = readFileSync(path, "utf8");
  }
  return files;
}

function expectSameOutput(result: RunResult, want: { exit: number; stdout: string[] }, unordered: boolean): void {
  if (want.exit !== 0) {
    // Nextflow stopped the run: so must the simulator, with a script error (not a refusal). What was printed
    // before the failure depends on timing, so it is not compared.
    expect(result.status).toBe("error");
    expect(result.error?.kind).toBe("script");
    return;
  }
  expect(result.error).toBeNull();
  expect(result.status).toBe(want.exit === 0 ? "success" : "error");
  if (unordered) expect([...result.stdout].sort()).toEqual([...want.stdout].sort());
  else expect(result.stdout).toEqual(want.stdout);
}

/** True when the script calls a method named `name` (the `uses_operator` check). */
function callsMethod(node: unknown, name: string): boolean {
  if (Array.isArray(node)) return node.some((n) => callsMethod(n, name));
  if (typeof node !== "object" || node === null) return false;
  const record = node as Record<string, unknown>;
  const method = record["method"] as { kind?: string; value?: unknown } | undefined;
  if (record["kind"] === "call" && method?.kind === "constant" && method.value === name) return true;
  return Object.values(record).some((v) => callsMethod(v, name));
}

function checkLevel(level: Level, code: string, result: RunResult): void {
  for (const check of level.checks) {
    if ("view" in check) {
      const { lines, unordered } = check.view;
      if (unordered === true) expect([...result.viewLines].sort()).toEqual([...lines].sort());
      else expect(result.viewLines).toEqual(lines);
    } else if ("launch_view" in check) {
      const { launch, lines, unordered } = check.launch_view;
      const extra = check.launch_view.extra_tile;
      const variantLevel = extra ? { ...level, map: { ...level.map, tiles: [...level.map.tiles, extra] } } : level;
      const variant = run(code, {
        files: Object.fromEntries(levelFiles(variantLevel, "solution")),
        seed: result.seed,
        taskExecutor: executeStationTask,
        ...(level.infrastructure === undefined ? {} : { infrastructure: level.infrastructure }),
        ...(launch === undefined ? {} : { launch }),
      });
      expect(variant.status).toBe("success");
      expect(unordered ? [...variant.viewLines].sort() : variant.viewLines).toEqual(unordered ? [...lines].sort() : lines);
    } else if ("stdout" in check) {
      const { lines, unordered } = check.stdout;
      if (unordered === true) expect([...result.stdout].sort()).toEqual([...lines].sort());
      else expect(result.stdout).toEqual(lines);
    } else if ("task_link" in check) {
      expect(checkTaskLink(check.task_link,result.producedFiles??[],result.trace).ok).toBe(true);
    } else if ("treatment_budget" in check) {
      const score=assessTreatmentBudget(check.treatment_budget,Object.fromEntries(levelFiles(level,"solution")),result.taskDiagnostics??[],result.producedFiles??[]);
      expect(score.ok).toBe(true);
      if(score.boom)expect(checkTaskResources(score.boom,result.producedFiles??[],result.trace).ok).toBe(true);
    } else if ("shared_resource" in check) {
      expect(checkSharedResource(check.shared_resource,result.producedFiles??[],result.trace).ok).toBe(true);
    } else if ("task_resources" in check) {
      expect(checkTaskResources(check.task_resources,result.producedFiles??[],result.trace).ok).toBe(true);
    } else if ("queue_window" in check) {
      expect(checkQueueWindow(check.queue_window, result.simulatedQueueSize, result.taskSchedules ?? [])).toBe(true);
    } else if ("task_retry" in check) {
      expect(checkTaskRetry(check.task_retry, result.taskSchedules ?? []).ok).toBe(true);
    } else if ("task_request" in check) {
      expect(checkTaskRequest(check.task_request, result.taskSchedules ?? []).ok).toBe(true);
    } else if ("task_concurrency" in check) {
      expect(checkTaskConcurrency(check.task_concurrency,result.taskSchedules??[]).ok).toBe(true);
    } else if ("task_outputs" in check) {
      expect(compareTaskOutputs(check.task_outputs,result.producedFiles??[]).ok).toBe(true);
    } else if ("practice" in check) {
      // The game tests the lesson-specific evidence and independent replays.
      // Conformance still checks the real output and requires a complete trace.
      expect(result.status).toBe("success");
      expect(result.trace.truncated).toBe(false);
    } else if ("uses_operator" in check) {
      expect(callsMethod(lintScript(code).script, check.uses_operator), `uses_operator ${check.uses_operator}`).toBe(true);
    } else if ("exit" in check) {
      expect(result.status).toBe(check.exit);
    } else {
      throw new Error(`check not supported by the simulator yet: ${Object.keys(check).join(", ")}`);
    }
  }
}

describe("conformance (conformance/runs.json, recorded with the real Nextflow)", () => {
  it("was recorded with the pinned Nextflow version", () => {
    expect(recorded.nextflow).toBe(readFileSync(join(root, ".nextflow-version"), "utf8").trim());
  });

  it("retains a native recording for every archived lesson", () => {
    expect([...archivedLevels.keys()].filter(key => !(key in recorded.runs))).toEqual([]);
  });

  it("covers every case directory", () => {
    const cases = readdirSync(join(root, "conformance/cases")).map((name) => `cases/${name}`);
    expect(cases.filter((c) => !(c in recorded.runs))).toEqual([]);
  });

  it("covers every per-process configuration case directory", () => {
    const cases = readdirSync(join(root, "conformance/config-process")).map((name) => `config-process/${name}`);
    expect(cases.filter((c) => !(c in recorded.runs))).toEqual([]);
  });

  it("covers every configuration case directory", () => {
    const cases = readdirSync(join(root, "conformance/config")).map((name) => `config/${name}`);
    expect(cases.filter((c) => !(c in recorded.runs))).toEqual([]);
  });

  it("covers every task case directory", () => {
    const cases = readdirSync(join(root, "conformance/task")).map((name) => `task/${name}`);
    expect(cases.filter((c) => !(c in recorded.runs))).toEqual([]);
  });

  it("covers every launch case directory", () => {
    const cases = readdirSync(join(root, "conformance/launch")).map((name) => `launch/${name}`);
    expect(cases.filter((c) => !(c in recorded.runs))).toEqual([]);
  });

  for (const [key, want] of Object.entries(recorded.runs)) {
    if (key.startsWith("task/")) {
      it(`${key}: the task.* of each task and the closures of the directives, like Nextflow`, () => {
        const files = caseFiles(join(root, "conformance", key));
        const launch = files["launch.json"] === undefined ? undefined : (JSON.parse(files["launch.json"]) as NonNullable<NonNullable<Parameters<typeof run>[1]>["launch"]>);
        // The scripts are `echo '<text>' > <file>`: the executor writes the text, which the workflow prints.
        const taskExecutor: TaskExecutor = ({ script }) => {
          const match = /^echo '([^']*)' > (\S+)$/.exec(script);
          return match === null ? { kind: "unsupported", message: `script ${script}` } : { kind: "success", files: { [match[2]!]: `${match[1]}\n` } };
        };
        const result = run(files["main.nf"]!, { files, taskExecutor, ...(launch === undefined ? {} : { launch }) });
        expectSameOutput(result, want, true);
      });
    } else if (key.startsWith("launch/")) {
      it(`${key}: parameters from the configuration, the profiles and the launch line, like \`nextflow run -profile --name\``, () => {
        const files = caseFiles(join(root, "conformance", key));
        const launch = JSON.parse(files["launch.json"]!) as NonNullable<NonNullable<Parameters<typeof run>[1]>["launch"]>;
        const result = run(files["main.nf"]!, { files, launch });
        expectSameOutput(result, want, false);
      });
    } else if (key.startsWith("config-process/")) {
      it(`${key}: the settings of each process, like the task.* of Nextflow`, () => {
        const dir = join(root, "conformance", key);
        const script = lintScript(readFileSync(join(dir, "main.nf"), "utf8")).script!;
        let profile = "";
        try {
          profile = readFileSync(join(dir, "profile"), "utf8").trim();
        } catch {
          // No profile file.
        }
        const config = resolveScope(readFileSync(join(dir, "nextflow.config"), "utf8"), { profiles: profile === "" ? [] : profile.split(",") });
        const lines = script.processes.map((p) => {
          const labels: string[] = [];
          const directives: Record<string, string | number> = {};
          for (const stmt of p.directives) {
            const e = stmt.kind === "expr" ? stmt.expr : null;
            if (e?.kind !== "call" || e.method.kind !== "constant" || e.args.positional[0]?.kind !== "constant") throw new Error(`${p.name}: a directive the test does not read`);
            const value = e.args.positional[0].value as string | number;
            if (e.method.value === "label") labels.push(value as string);
            else directives[e.method.value as string] = value;
          }
          const settings = processSettings(config, { name: p.name, labels, directives });
          return `${p.name} cpus=${settings.get("cpus") ?? 1} queue=${settings.get("queue") ?? null} station=${settings.get("ext.station") ?? null} note=${settings.get("ext.note") ?? null}`;
        });
        expect([...lines].sort()).toEqual(want.stdout);
      });
    } else if (key.startsWith("config/")) {
      it(`${key}: same resolved configuration as \`nextflow config -flat\``, () => {
        const dir = join(root, "conformance", key);
        const source = readFileSync(join(dir, "nextflow.config"), "utf8");
        let profile = "";
        try {
          profile = readFileSync(join(dir, "profile"), "utf8").trim();
        } catch {
          // No profile file.
        }
        const lines = resolveConfig(source, { profiles: profile === "" ? [] : profile.split(",") });
        expect([...lines].sort()).toEqual(want.stdout);
      });
    } else if (key.startsWith("cases/")) {
      it(`${key}: same output as Nextflow, for ${SEEDS.length} seeds`, () => {
        const files = caseFiles(join(root, "conformance", key));
        const script = files["main.nf"]!;
        for (const seed of SEEDS) expectSameOutput(run(script, { files, seed }), want, script.startsWith(UNORDERED));
      }, CASE_TIMEOUT_MS);
    } else {
      it(`${key}: the solution prints what Nextflow prints and passes the level checks, for ${SEEDS.length} seeds`, () => {
        const parsed = parseLevel(readFileSync(levelPath(key), "utf8"));
        if (!parsed.ok) throw new Error(`${key}: invalid level`);
        const files = Object.fromEntries(levelFiles(parsed.level, "solution"));
        const script = files["main.nf"]!;
        const { infrastructure, launch } = parsed.level;
        if (infrastructure?.model === "slurm") {
          // Native config probes, independent of the local run used for file and view checks.
          const config = files["nextflow.config"]!;
          expect(resolveConfig(config).sort()).toEqual(want.slurmConfig?.withoutProfile);
          expect(resolveConfig(config, { profiles: launch?.profile ?? [] }).sort()).toEqual(want.slurmConfig?.withProfile);
        }
        const unordered = parsed.level.checks.some((c) => ("view" in c && c.view.unordered === true) || "treatment_budget" in c);
        for (const seed of SEEDS) {
          const result = run(script, { files, seed, ...(parsed.level.launch === undefined ? {} : { launch: parsed.level.launch }), ...(parsed.level.infrastructure === undefined ? {} : { infrastructure: parsed.level.infrastructure }), ...(parsed.level.checks.some(c=>"task_outputs" in c||"treatment_budget" in c)?{taskExecutor:executeStationTask}:{}) });
          expectSameOutput(result, want, unordered);
          checkLevel(parsed.level, script, result);
          if (infrastructure?.model === "slurm") expect(result.simulatedExecutor).toBe("slurm");
          for (const check of parsed.level.checks) {
            if ("queue_window" in check) {
              // Native Nextflow resolves the limit. Only the simulator owns the clock.
              expect(want.slurmConfig?.withProfile).toContain(`executor.queueSize = ${result.simulatedQueueSize}`);
              expect(want.slurmConfig?.withoutProfile).toEqual([]);
              if (check.queue_window.max_cpu_ms !== undefined) {
                const native = want.slurmConfig?.taskSettings;
                expect(native).toBeDefined();
                for (const schedule of result.taskSchedules!) {
                  for (const settings of Object.values(schedule.taskSettings)) expect(settings).toMatchObject(native!);
                }
              }
            }
            if ("task_retry" in check) {
              const retry = check.task_retry;
              const attempts = result.taskSchedules!.filter(s => s.process === retry.process)
                .flatMap(s => Object.values(s.taskSettings))
                .map(settings => ({ attempt: settings["attempt"], memory: settings["memory"] }));
              // Only compare requests. The game threshold and the controlled exit 42 are different failure causes.
              expect(attempts).toEqual(want.controlledRetry);
            }
            if (!("task_request" in check)) continue;
            const native = want.slurmConfig?.taskSettings;
            expect(native).toBeDefined();
            const schedules = result.taskSchedules!.filter(s => s.process === check.task_request.process);
            for (const schedule of schedules) {
              for (const settings of Object.values(schedule.taskSettings)) expect(settings).toMatchObject(native!);
            }
          }
        }
      }, CASE_TIMEOUT_MS);
    }
  }
});

// The queue is a game model. No duration or scheduling decision comes from a native run.
it("regional-queue changes only the profile and makes two of six sieve tasks wait in the simulation", () => {
  const key = "levels/act-08-regional-centre/01-regional-queue.yaml";
  const parsed = parseLevel(readFileSync(levelPath(key), "utf8"));
  if (!parsed.ok) throw new Error(`${key}: invalid level`);
  const { level } = parsed;
  expect(recorded.runs[key]?.slurmConfig).toBeDefined();
  const starter = Object.fromEntries(levelFiles(level, "starter"));
  const solution = Object.fromEntries(levelFiles(level, "solution"));
  expect(starter["main.nf"]).toEqual(solution["main.nf"]);
  const options = { infrastructure: level.infrastructure!, taskExecutor: executeStationTask };
  const script = starter["main.nf"]!;
  const wrongProfile = run(script, { ...options, files: starter, launch: level.launch! });
  expect(wrongProfile.error?.kind).toBe("simulation");
  expect(wrongProfile.taskSchedules).toEqual([]);
  expect(run(script, { ...options, files: solution }).error?.kind).toBe("simulation");
  const result = run(script, { ...options, files: solution, launch: level.launch! });
  expect(result.error).toBeNull();
  const starts = result.taskSchedules![0]!.events.filter((e) => e.phase === "start");
  expect(starts).toHaveLength(6);
  expect(starts.filter((e) => e.time === 0)).toHaveLength(4);
  expect(starts.filter((e) => e.time! > 0)).toHaveLength(2);
});

it("station-resources must fix the task request even when all six readings already match", () => {
  const key = "levels/act-08-regional-centre/02-station-resources.yaml";
  const parsed = parseLevel(readFileSync(levelPath(key), "utf8"));
  if (!parsed.ok) throw new Error(`${key}: invalid level`);
  const { level } = parsed;
  const request = level.checks.find(c => "task_request" in c)!.task_request;
  const starter = Object.fromEntries(levelFiles(level, "starter"));
  const solution = Object.fromEntries(levelFiles(level, "solution"));
  expect(starter["main.nf"]).toEqual(solution["main.nf"]);
  const play = (files: Record<string, string>) => run(files["main.nf"]!, {
    files, infrastructure: level.infrastructure!, launch: level.launch!, taskExecutor: executeStationTask,
  });
  const before = play(starter);
  expectSameOutput(before, recorded.runs[key]!, true);
  expect(checkTaskRequest(request, before.taskSchedules!)).toEqual({ ok: false, matched: 0, total: 6 });
  const after = play(solution);
  expect(checkTaskRequest(request, after.taskSchedules!)).toEqual({ ok: true, matched: 6, total: 6 });
  // Only the simulated scheduler controls the number of tasks admitted at time zero.
  const starts = after.taskSchedules![0]!.events.filter(e => e.phase === "start");
  expect(starts.filter(e => e.time === 0)).toHaveLength(2);
  expect(starts.filter(e => e.time! > 0)).toHaveLength(4);
});

it("retry-upstream needs a retry and cannot pass just by asking for 8 GB upfront", () => {
  const key = "levels/act-08-regional-centre/03-retry-upstream.yaml";
  const parsed = parseLevel(readFileSync(levelPath(key), "utf8"));
  if (!parsed.ok) throw new Error(`${key}: invalid level`);
  const { level } = parsed;
  const retry = level.checks.find(c => "task_retry" in c)!.task_retry;
  const files = Object.fromEntries(levelFiles(level, "starter"));
  const play = (script: string) => run(script, {
    files, infrastructure: level.infrastructure!, launch: level.launch!, taskExecutor: executeStationTask,
  });
  const start = play(files["main.nf"]!);
  expect(start.error?.kind).toBe("simulation");
  expect(start.viewLines).toEqual([]);
  expect(checkTaskRetry(retry, start.taskSchedules!)).toEqual({ ok: false, attempts: 1 });
  const unchanged = play(files["main.nf"]!.replace("maxRetries 1", "errorStrategy 'retry'\n    maxRetries 1"));
  expect(unchanged.error?.kind).toBe("simulation");
  expect(checkTaskRetry(retry, unchanged.taskSchedules!)).toEqual({ ok: false, attempts: 2 });
  const upfront = play(files["main.nf"]!.replace("memory '4 GB'", "memory '8 GB'"));
  expectSameOutput(upfront, recorded.runs[key]!, false);
  expect(checkTaskRetry(retry, upfront.taskSchedules!)).toEqual({ ok: false, attempts: 1 });
});
