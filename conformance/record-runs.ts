/**
 * Records what the real Nextflow prints when it runs:
 * - every case of conformance/cases/<name>/ (main.nf and its input files);
 * - the solution of every browser level of levels/.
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
import { compareTaskOutputs, type Check } from "../packages/levels/dist/index.js";
import { formatIssue, loadPack, writeLevelFiles } from "../packages/levels/dist/node.js";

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
}

const UNORDERED = "// conformance: unordered";

function sortedIf(unordered: boolean, run: RecordedRun): RecordedRun {
  return unordered ? { ...run, stdout: [...run.stdout].sort() } : run;
}

/** Runs main.nf in a fresh copy of `prepare`'s directory. */
async function run(prepare: (dir: string) => Promise<void> | void, checks: readonly Check[] = []): Promise<RecordedRun> {
  // Real path: on macOS /tmp is a link to /private/tmp, and Nextflow prints real paths.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-run-")));
  try {
    await prepare(dir);
    const outputs = checks.flatMap(c => "task_outputs" in c ? [c.task_outputs] : []);
    if (outputs.length) {
      mkdirSync(join(dir,"bin"), {recursive:true});
      const quote = (s:string) => "'"+s.replaceAll("'","'\\''")+"'";
      writeFileSync(join(dir,"bin/station"), "#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/main.js"))+' "$@"\n', { mode: 0o755, flag:"wx" });
    }
    const result = spawnSync(nextflow, ["-q", "run", "main.nf"], { cwd: dir, env, encoding: "utf8" });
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
    return { exit: result.status ?? -1, stdout: stdout === "" ? [] : stdout.split("\n") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const only = process.argv.slice(2);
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

const pack = await loadPack(join(root, "levels"));
if (pack.issues.length > 0) throw new Error(`levels/ is not a valid pack:\n${pack.issues.map((i) => formatIssue(i.file, i.issue)).join("\n")}`);
for (const { file, level } of pack.levels) {
  if (level.mode !== "browser") continue;
  const key = `levels/${file}`;
  if (!wanted(key)) continue;
  const unordered = level.checks.some((c) => ("view" in c && c.view.unordered === true) || ("stdout" in c && c.stdout.unordered === true));
  runs[key] = sortedIf(
    unordered,
    await run(async (dir) => {
      await writeLevelFiles(level, "solution", dir);
    }, level.checks),
  );
  console.log(`${key}: ${runs[key]!.stdout.length} lines`);
}

const sorted = Object.fromEntries(Object.entries(runs).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(output, `${JSON.stringify({ nextflow: pinned, runs: sorted }, null, 2)}\n`);
