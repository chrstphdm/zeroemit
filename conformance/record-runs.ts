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
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLevelFile, writeLevelFiles } from "../packages/levels/dist/node.js";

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
  /** Lines printed on stdout, paths relative to the launch directory. */
  stdout: string[];
}

/** Runs main.nf in a fresh copy of `prepare`'s directory. */
async function run(prepare: (dir: string) => Promise<void> | void): Promise<RecordedRun> {
  // Real path: on macOS /tmp is a link to /private/tmp, and Nextflow prints real paths.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-run-")));
  try {
    await prepare(dir);
    const result = spawnSync(nextflow, ["-q", "run", "main.nf"], { cwd: dir, env, encoding: "utf8" });
    const stdout = result.stdout.split(`${dir}/`).join("").replace(/\n$/, "");
    if (result.status !== 0) process.stderr.write(`${dir}: exit ${result.status}\n${result.stderr}${result.stdout}\n`);
    return { exit: result.status ?? -1, stdout: stdout === "" ? [] : stdout.split("\n") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function yamlFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => join(dir, f))
    .sort();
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
  runs[`cases/${name}`] = await run((dir) => cpSync(caseDir, dir, { recursive: true }));
  console.log(`cases/${name}: ${runs[`cases/${name}`]!.stdout.length} lines`);
}

for (const file of yamlFiles(join(root, "levels"))) {
  const parsed = await loadLevelFile(file);
  if (!parsed.ok) throw new Error(`${file}: invalid level`);
  if (parsed.level.mode !== "browser") continue;
  const key = relative(root, file);
  if (!wanted(key)) continue;
  runs[key] = await run(async (dir) => {
    await writeLevelFiles(parsed.level, "solution", dir);
  });
  console.log(`${key}: ${runs[key]!.stdout.length} lines`);
}

const sorted = Object.fromEntries(Object.entries(runs).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(output, `${JSON.stringify({ nextflow: pinned, runs: sorted }, null, 2)}\n`);
