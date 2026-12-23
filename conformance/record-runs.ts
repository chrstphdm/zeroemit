/**
 * Records what the real Nextflow prints when it runs:
 * - every case of conformance/cases/<name>/ (main.nf and its input files);
 * - the solution of every browser level of levels/ and conformance/archive/levels/.
 *
 * Writes conformance/runs.json. The simulator must print the same lines
 * (packages/sim/src/conformance.test.ts). Paths are normalised as in
 * docs/07-format-niveau.md: the launch directory prefix is removed.
 *
 * Requires the pinned Nextflow (.nextflow-version) and a build of
 * packages/levels (pnpm build).
 *
 * Usage: node conformance/record-runs.ts            (nextflow on the PATH)
 *        NEXTFLOW=/path/to/nextflow node conformance/record-runs.ts
 *        node conformance/record-runs.ts <key>...   (only these runs, e.g. cases/fork,
 *                                                   merged into the existing runs.json)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, lstatSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { archivedLevels } from "./archived-levels.ts";
import { nativeTreatmentBudget } from "./native-treatment-budget.ts";
import { compareTaskOutputs, launchArgs, type Check, type Launch } from "../packages/levels/dist/index.js";
import { formatIssue, loadLevelFile, loadPack, writeLevelFiles } from "../packages/levels/dist/node.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };

const pinned = readFileSync(join(root, ".nextflow-version"), "utf8").trim();
const version = execFileSync(nextflow, ["-v"], { env, encoding: "utf8" });
if (!version.includes(`version ${pinned}`)) throw new Error(`Nextflow ${pinned} required, found: ${version.trim()}`);

export interface RecordedRun {
  /** Exit status of `nextflow run`. */
  exit: number;
  /**
   * Lines printed on stdout, paths relative to the launch directory. Sorted
   * when the order is not guaranteed, so that recording again gives the same
   * file (the CI checks it).
   */
  stdout: string[];
  /** A test wrapper exits 42 once. The native trace measures requests, never memory exhaustion. */
  controlledRetry?: { attempt: number; memory: number }[];
  /** A cluster profile is inspected by nextflow config only. Its task output is recorded locally. */
  slurmConfig?: {
    withoutProfile: string[];
    withProfile: string[];
    taskSettings?: ReturnType<typeof probeTaskSettings>;
  };
}

const UNORDERED = "// conformance: unordered";

function sortedIf(unordered: boolean, run: RecordedRun): RecordedRun {
  return unordered ? { ...run, stdout: [...run.stdout].sort() } : run;
}

// Read only this level's config. Host configuration must never select an executor here.
const isolatedConfig = ["-C", "nextflow.config"];

/** Probe the resolved directives only. A local exec task reads task.* without any cluster configuration. */
function probeTaskSettings(dir: string, lines: string[]) {
  const local = join(dir, "local-probe");
  mkdirSync(local);
  writeFileSync(join(local, "nextflow.config"), lines.join("\n") + "\n");
  writeFileSync(join(local, "main.nf"), `process SIEVE {
    exec:
    println groovy.json.JsonOutput.toJson([
        cpus: task.cpus,
        memory: task.memory.toBytes(),
        time: task.time.toMillis(),
        queue: task.queue
    ])
}

workflow {
    SIEVE()
}
`);
  const result = execFileSync(nextflow, [...isolatedConfig, "-q", "run", "main.nf"], { cwd: local, env, encoding: "utf8" });
  return JSON.parse(result) as { cpus: number; memory: number; time: number; queue: string };
}

function inspectSlurm(dir: string, launch?: Launch): RecordedRun["slurmConfig"] {
  if (!launch?.profile?.length || launch.params) throw new Error("Expected a SLURM profile without launch parameters");
  const config = (profiles: string[]) =>
    execFileSync(nextflow, [...isolatedConfig, "config", "-flat", ...profiles], { cwd: dir, env, encoding: "utf8" })
      .split(/\r?\n/).filter(Boolean).sort();
  const withoutProfile = config([]);
  const withProfile = config(launchArgs(launch));
  if (withoutProfile.length !== 0 || !withProfile.includes("process.executor = 'slurm'")) {
    throw new Error("Expected an unconfigured local default and SLURM only in the selected profile");
  }
  // Allow-list the four plain process settings. In particular, do not forward process.executor.
  const settings = withProfile.filter(line => /^process\.(cpus|memory|time|queue) = /.test(line));
  if (settings.length === 0) return { withoutProfile, withProfile };
  if (settings.length !== 4) throw new Error("Expected all four SLURM resource settings");
  return { withoutProfile, withProfile, taskSettings: probeTaskSettings(dir, settings) };
}

// This capacity is used for admission by the local executor. The task only reads a small JSON file.
const retryConfig = `executor.memory = '8 GB'
trace {
    enabled = true
    file = 'retry.tsv'
    raw = true
    fields = 'process,attempt,memory,status,exit'
}
`;

function verifyRetry(dir: string, spec: Extract<Check, { task_retry: unknown }>["task_retry"]) {
  const trace = readFileSync(join(dir, "retry.tsv"), "utf8").trimEnd().split(/\r?\n/);
  const expected = [
    "process\tattempt\tmemory\tstatus\texit",
    `${spec.process}\t1\t${spec.initial_memory_bytes}\tFAILED\t42`,
    `${spec.process}\t2\t${spec.final_memory_bytes}\tCOMPLETED\t0`,
  ];
  if (spec.attempts !== 2 || trace.join("\n") !== expected.join("\n")) {
    throw new Error("Unexpected native retry trace: " + trace.join("\n"));
  }
  return trace.slice(1).map(row => {
    const [, attempt, memory] = row.split("\t");
    return { attempt: Number(attempt), memory: Number(memory) };
  });
}

/** Runs main.nf in a fresh copy of `prepare`'s directory. */
async function run(prepare: (dir: string) => Promise<void> | void, checks: readonly Check[] = [], launch?: Launch, slurm = false): Promise<RecordedRun> {
  // Real path: on macOS /tmp is a link to /private/tmp, and Nextflow prints real paths.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-run-")));
  try {
    await prepare(dir);
    const concurrency = checks.flatMap(c => "task_concurrency" in c ? [c.task_concurrency] : []);
    if (concurrency.length) {
      // Preserve the level's configuration, including profiles selected at launch.
      writeFileSync(join(dir, "nextflow.config"), "\ntrace {\n  enabled = true\n  file = 'concurrency.tsv'\n  raw = true\n  fields = 'task_id,process,status,start,complete'\n}\n", { flag: "a" });
    }
    const links = checks.flatMap((c) => ("task_link" in c ? [c.task_link] : []));
    const budgets=checks.flatMap(c=>"treatment_budget" in c?[c.treatment_budget]:[]);
    const outputs = checks.flatMap(c => "task_outputs" in c ? [c.task_outputs] : []);
    const retry = checks.find(c => "task_retry" in c)?.task_retry;
    if (retry && (!slurm || retry.process !== "SIEVE" || !outputs.length)) {
      throw new Error("The native retry probe requires one SIEVE task and a checked output");
    }
    if (outputs.length || budgets.length || links.length || checks.some((c) => "launch_view" in c)) {
      mkdirSync(join(dir,"bin"), {recursive:true});
      const quote = (s:string) => "'"+s.replaceAll("'","'\\''")+"'";
      // Fail the first invocation only. The retry runs the unmodified station command.
      const failOnce = retry ? "if mkdir " + quote(join(dir, ".attempted")) + " 2>/dev/null; then exit 42; fi\n" : "";
      writeFileSync(join(dir,"bin/station"), "#!/bin/sh\n"+failOnce+"exec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/main.js"))+' "$@"\n', { mode: 0o755, flag:"wx" });
      writeFileSync(join(dir,"bin/field"), "#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/field-main.js"))+' "$@"\n', { mode: 0o755, flag:"wx" });
    }
    // Never submit a job. Only config sees the cluster profile. Both reference files
    // and stdout come from the same main.nf under the verified local default.
    const slurmConfig = slurm ? inspectSlurm(dir, launch) : undefined;
    for (const check of checks) {
      if ("queue_window" in check) {
        const setting = slurmConfig?.withProfile.find(line => line.startsWith("executor.queueSize = "));
        const limit = Number(setting?.split(" = ")[1]);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > check.queue_window.max_in_flight) {
          throw new Error("The native SLURM profile must explicitly limit the number of tasks to the team's quota");
        }
      }
      if (!("task_request" in check)) continue;
      const expected = check.task_request;
      const actual = slurmConfig?.taskSettings;
      if (expected.process !== "SIEVE" || !actual || actual.cpus !== expected.cpus ||
          actual.memory !== expected.memory_bytes || actual.time !== expected.time_ms || actual.queue !== expected.queue) {
        throw new Error("Native SIEVE task settings differ from task_request: " + JSON.stringify(actual));
      }
    }
    if (retry) writeFileSync(join(dir, "local-retry.config"), retryConfig, { flag: "wx" });
    const localConfig = retry ? ["-C", "local-retry.config"] : isolatedConfig;
    const args = slurm ? [...localConfig, "-q", "run", "main.nf"] : ["-q", "run", "main.nf", ...launchArgs(launch)];
    const result = spawnSync(nextflow, args, { cwd: dir, env, encoding: "utf8" });
    const stdout = result.stdout.split(`${dir}/`).join("").replace(/\n$/, "");
    if (result.status !== 0) process.stderr.write(`${dir}: exit ${result.status}\n${result.stderr}${result.stdout}\n`);
    if (outputs.length) {
      if (result.status !== 0) throw new Error("Native treatment process failed");
      const work=join(dir,"work");
      const files=readdirSync(work,{recursive:true,encoding:"utf8"}).filter(p=>/^[^/]+\/[^/]+\/[^/]+$/.test(p)&&lstatSync(join(work,p)).isFile()).map(p=>({path:p,content:readFileSync(join(work,p),"utf8")}));
      for(const check of outputs)if(!compareTaskOutputs({name:check.name,contents:check.contents},files).ok)throw new Error("Native task output check failed: "+check.name);
      // The file system cannot attest channel metadata. For tuple lessons the native
      // stdout check explicitly observes the metadata and the contents together.
      if(outputs.some(c=>c.metadata!==undefined)){
        const view=checks.find(c=>"view" in c);
        if(!view||!("view" in view))throw Error("Native tuple check requires an explicit view observation");
        const actual=stdout===""?[]:stdout.split("\n");
        const want=[...view.view.lines];
        if(view.view.unordered){actual.sort();want.sort();}
        if(JSON.stringify(actual)!==JSON.stringify(want))throw Error("Native tuple observation failed");
      }
    }

    if (links.length) {
      if (result.status !== 0) throw Error("Native chain run failed");
      const work = join(dir, "work"),
        paths = readdirSync(work, { recursive: true, encoding: "utf8" });
      const taskDirs = paths
        .filter((p) => /^[^/]+\/[^/]+\/\.command\.sh$/.test(p))
        .map((p) => join(work, p.slice(0, -"/.command.sh".length)));
      // Each supported stage in the reference exercises has a distinct command.
      const station: Record<string, string> = {
        SIEVE: "station sieve", SEPARATE: "station separator", DIGEST: "station digester",
        DRONE: "field drone", LAB: "field lab", MOBILE: "field mobile",
      };
      for (const link of links) {
        const src = station[link.from],
          dst = station[link.to];
        if (!src || !dst) throw Error("No native task_link adapter for " + link.from + " -> " + link.to);
        const command = (d: string, name: string) =>
          readFileSync(join(d, ".command.sh"), "utf8")
            .split("\n")
            .some((l) => l.trim().startsWith(name + " "));
        const upstream = taskDirs.filter((d) => command(d, src)),
          downstream = taskDirs.filter((d) => command(d, dst));
        if (upstream.length !== link.count || downstream.length !== link.count) throw Error("Native task link count mismatch");
        const produced = new Set(upstream.map((d) => realpathSync(join(d, link.output))));
        const used = new Set<string>();
        for (const d of downstream) {
          const staged = join(d, link.output),
            actual = realpathSync(staged);
          if (!lstatSync(staged).isSymbolicLink() || !produced.has(actual) || used.has(actual))
            throw Error("Native task link missing or duplicated: " + link.output);
          used.add(actual);
        }
        console.log("Native link " + link.from + " -> " + link.to + ": " + used.size + " actual staged symlinks");
      }
    }
    if(budgets.length){
      if(result.status!==0)throw Error("Native budget run failed");
      for(const spec of budgets){const score=nativeTreatmentBudget(dir,spec);if(!score.ok)throw Error("Native budget objective failed: "+JSON.stringify(score));console.log("Native budget "+JSON.stringify(score));}
    }
    if(concurrency.length){
      if(result.status!==0)throw Error("Native concurrency run failed");
      const [header,...lines]=readFileSync(join(dir,"concurrency.tsv"),"utf8").trimEnd().split(/\r?\n/);
      const fields=header!.split("\t");
      for(const field of ["task_id","process","status","start","complete"])if(!fields.includes(field))throw Error("Missing native trace field "+field);
      const tasks=lines.map(line=>Object.fromEntries(line.split("\t").map((value,i)=>[fields[i]!,value])));
      for(const spec of concurrency){
        const selected=tasks.filter(t=>t.process===spec.process);
        if(selected.length!==spec.completed||new Set(selected.map(t=>t.task_id)).size!==spec.completed)throw Error("Native completed task count mismatch: "+spec.process);
        const endpoints:{time:number;delta:number}[]=[];
        // A task can start and complete within the same millisecond of the trace (macOS, probed): an empty interval, not an invalid one.
        for(const t of selected){
          const start=Number(t.start),end=Number(t.complete);
          if(t.status!=="COMPLETED"||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<=0||end<start)throw Error("Invalid native task interval");
          endpoints.push({time:start,delta:1},{time:end,delta:-1});
        }
        let active=0,peak=0;
        for(const e of endpoints.sort((a,b)=>a.time-b.time||a.delta-b.delta)){active+=e.delta;peak=Math.max(peak,active);}
        if(active!==0||peak>spec.max_forks)throw Error("Native concurrency exceeds expected bound: "+peak);
        console.log("Native trace "+spec.process+": "+selected.length+" completed tasks, observed running peak "+peak+" <= "+spec.max_forks);
      }
    }
    return {
      exit: result.status ?? -1,
      stdout: stdout === "" ? [] : stdout.split("\n"),
      ...(slurmConfig ? { slurmConfig } : {}),
      ...(retry ? { controlledRetry: verifyRetry(dir, retry) } : {}),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const only = process.argv.slice(2).map(key => key.replace(/^conformance\/archive\/levels\//, "levels/"));
const output = join(here, "runs.json");
const runs: Record<string, RecordedRun> =
  only.length === 0 ? {} : (JSON.parse(readFileSync(output, "utf8")) as { runs: Record<string, RecordedRun> }).runs;
const wanted = (key: string) => only.length === 0 || only.includes(key);

const casesDir = join(here, "cases");
for (const name of readdirSync(casesDir).sort()) {
  const caseDir = join(casesDir, name);
  if (!statSync(caseDir).isDirectory() || !wanted(`cases/${name}`)) continue;
  const unordered = readFileSync(join(caseDir, "main.nf"), "utf8").startsWith(UNORDERED);
  runs[`cases/${name}`] = sortedIf(unordered, await run((dir) => cpSync(caseDir, dir, { recursive: true })));
  console.log(`cases/${name}: ${runs[`cases/${name}`]!.stdout.length} lines`);
}

// Configuration cases: `nextflow config -flat` on conformance/config/<name>/nextflow.config, with the
// profiles listed in the optional file `profile` (as in `-profile a,b`). Lines are sorted: Nextflow
// prints the scopes in an order of its own.
const configDir = join(here, "config");
for (const name of readdirSync(configDir).sort()) {
  const caseDir = join(configDir, name);
  if (!statSync(caseDir).isDirectory() || !wanted(`config/${name}`)) continue;
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-config-")));
  try {
    cpSync(caseDir, dir, { recursive: true });
    let profile = "";
    try {
      profile = readFileSync(join(caseDir, "profile"), "utf8").trim();
    } catch {
      // No profile file: no `-profile`.
    }
    const result = spawnSync(nextflow, ["config", "-flat", ...(profile === "" ? [] : ["-profile", profile])], { cwd: dir, env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`config/${name}: exit ${result.status}\n${result.stderr}${result.stdout}`);
    const lines = result.stdout.replace(/\n$/, "").split("\n").filter((l) => l !== "");
    runs[`config/${name}`] = { exit: 0, stdout: lines.sort() };
    console.log(`config/${name}: ${lines.length} lines`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Per-process configuration cases: a script of `exec:` processes that print what `task.*` resolved to,
// run with the nextflow.config of the case and the optional `profile` file.
const processConfigDir = join(here, "config-process");
for (const name of readdirSync(processConfigDir).sort()) {
  const caseDir = join(processConfigDir, name);
  if (!statSync(caseDir).isDirectory() || !wanted(`config-process/${name}`)) continue;
  let profile = "";
  try {
    profile = readFileSync(join(caseDir, "profile"), "utf8").trim();
  } catch {
    // No profile file.
  }
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-config-process-")));
  try {
    cpSync(caseDir, dir, { recursive: true });
    const result = spawnSync(nextflow, ["-q", "run", "main.nf", ...(profile === "" ? [] : ["-profile", profile])], { cwd: dir, env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`config-process/${name}: exit ${result.status}\n${result.stderr}${result.stdout}`);
    const lines = result.stdout.replace(/\n$/, "").split("\n").filter((l) => l !== "");
    runs[`config-process/${name}`] = { exit: 0, stdout: lines.sort() };
    console.log(`config-process/${name}: ${lines.length} lines`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Launch cases: `nextflow run main.nf` with the nextflow.config of the case and the launch line described
// by `launch.json` (`profile`: names for `-profile a,b`; `params`: `--name value`), the level field `launch`.
const launchDir = join(here, "launch");
for (const name of readdirSync(launchDir).sort()) {
  const caseDir = join(launchDir, name);
  if (!statSync(caseDir).isDirectory() || !wanted(`launch/${name}`)) continue;
  const launch = JSON.parse(readFileSync(join(caseDir, "launch.json"), "utf8")) as Launch;
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-launch-")));
  try {
    cpSync(caseDir, dir, { recursive: true });
    const result = spawnSync(nextflow, ["-q", "run", "main.nf", ...launchArgs(launch)], { cwd: dir, env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`launch/${name}: exit ${result.status}\n${result.stderr}${result.stdout}`);
    const lines = result.stdout.replace(/\n$/, "").split("\n").filter((l) => l !== "");
    runs[`launch/${name}`] = { exit: 0, stdout: lines };
    console.log(`launch/${name}: ${lines.length} lines`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Task cases: a script of processes whose script writes what `task.*` resolved to into a file that the
// workflow prints; run with the nextflow.config of the case and the optional `launch.json` (see launch/).
const taskDir = join(here, "task");
for (const name of readdirSync(taskDir).sort()) {
  const caseDir = join(taskDir, name);
  if (!statSync(caseDir).isDirectory() || !wanted(`task/${name}`)) continue;
  let launch: Launch | undefined;
  try {
    launch = JSON.parse(readFileSync(join(caseDir, "launch.json"), "utf8"));
  } catch {
    // No launch line.
  }
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-task-")));
  try {
    cpSync(caseDir, dir, { recursive: true });
    const result = spawnSync(nextflow, ["-q", "run", "main.nf", ...launchArgs(launch)], { cwd: dir, env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`task/${name}: exit ${result.status}\n${result.stderr}${result.stdout}`);
    const lines = result.stdout.replace(/\n$/, "").split("\n").filter((l) => l !== "");
    runs[`task/${name}`] = { exit: 0, stdout: lines.sort() };
    console.log(`task/${name}: ${lines.length} lines`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const pack = await loadPack(join(root, "levels"));
if (pack.issues.length > 0) throw new Error(`levels/ is not a valid pack:\n${pack.issues.map((i) => formatIssue(i.file, i.issue)).join("\n")}`);
const levels = pack.levels.map(({ file, level }) => ({ key: `levels/${file}`, level }));
for (const [key, path] of archivedLevels) {
  if (levels.some(entry => entry.key === key)) throw new Error(`${key}: recording key already in use`);
  const parsed = await loadLevelFile(path);
  if (!parsed.ok) throw new Error(parsed.issues.map(issue => formatIssue(path, issue)).join("\n"));
  levels.push({ key, level: parsed.level });
}
for (const { key, level } of levels) {
  if (level.mode !== "browser") continue;
  if (!wanted(key)) continue;
  const unordered = level.checks.some((c) => ("view" in c && c.view.unordered === true) || ("stdout" in c && c.stdout.unordered === true) || "treatment_budget" in c);
  const prepare = async (dir: string) => { await writeLevelFiles(level, "solution", dir); };
  const slurm = level.infrastructure?.model === "slurm";
  if (slurm && level.checks.some(c => "launch_view" in c || "task_concurrency" in c)) {
    throw new Error(`${key}: SLURM reference runs cannot certify alternative launches or concurrency`);
  }
  runs[key] = sortedIf(unordered, await run(prepare, level.checks, level.launch, slurm));
  // Other launches have their own expectations in YAML. Never replace the
  // primary recording or apply its file checks to a different workload.
  for (const check of level.checks) {
    if (!("launch_view" in check)) continue;
    const { launch, lines, unordered = false } = check.launch_view;
    const extra = check.launch_view.extra_tile;
    const variantLevel = extra
      ? { ...level, map: { ...level.map, tiles: [...level.map.tiles, extra] } }
      : level;
    const variant = sortedIf(unordered, await run(async dir => {
      await writeLevelFiles(variantLevel, "solution", dir);
    }, [check], launch));
    const expected = unordered ? [...lines].sort() : lines;
    if (variant.exit !== 0 || JSON.stringify(variant.stdout) !== JSON.stringify(expected)) {
      throw new Error(`${key}: launch_view ${launchArgs(launch).join(" ")} expected ${JSON.stringify(expected)}, got ${JSON.stringify(variant)}`);
    }
  }
  console.log(`${key}: ${runs[key]!.stdout.length} lines`);
}

// Snippets: short scripts a beginner could write (conformance/snippets/<theme>.json, with the input files of
// conformance/snippets/files/), recorded into their own file conformance/snippets/runs.json and replayed by
// packages/sim/src/snippets.test.ts. Selected with `snippets` (all of them) or `snippets/<theme>`.
const snippetsDir = join(here, "snippets");
const snippetsOutput = join(snippetsDir, "runs.json");
const wantedThemes = (theme: string) => only.length === 0 || only.includes("snippets") || only.includes(`snippets/${theme}`);
const themes = readdirSync(snippetsDir).filter((f) => f.endsWith(".json") && !["runs.json", "coverage.json"].includes(f) && wantedThemes(f.slice(0, -5)));
if (themes.length > 0) {
  let previous: Record<string, RecordedRun> = {};
  try {
    if (only.length > 0) previous = (JSON.parse(readFileSync(snippetsOutput, "utf8")) as { runs: Record<string, RecordedRun> }).runs;
  } catch {
    // Not recorded yet.
  }
  const snippetRuns: Record<string, RecordedRun> = { ...previous };
  for (const file of themes) {
    const theme = file.slice(0, -5);
    const list = JSON.parse(readFileSync(join(snippetsDir, file), "utf8")) as { name: string; code: string; unordered: boolean }[];
    for (const snippet of list) {
      const recorded = await run((dir) => {
        cpSync(join(snippetsDir, "files"), dir, { recursive: true });
        writeFileSync(join(dir, "main.nf"), snippet.code);
      });
      snippetRuns[`${theme}/${snippet.name}`] = sortedIf(snippet.unordered, recorded);
    }
    console.log(`snippets/${theme}: ${list.length} snippets`);
  }
  const sortedSnippets = Object.fromEntries(Object.entries(snippetRuns).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(snippetsOutput, `${JSON.stringify({ nextflow: pinned, runs: sortedSnippets }, null, 2)}\n`);
}

const sorted = Object.fromEntries(Object.entries(runs).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(output, `${JSON.stringify({ nextflow: pinned, runs: sorted }, null, 2)}\n`);
