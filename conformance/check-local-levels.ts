/**
 * Checks every local level of levels/ with the real tools (rule 6 of
 * docs/07-format-niveau.md):
 * - solution: `nextflow lint` without error or warning, `nextflow run`
 *   passes the level's checks, `nf-test test` passes, and fails again with
 *   each station of a `catches_fault` check out of order (ADR 0014);
 * - starter: `nextflow lint` without error (a `fix` level may start with
 *   lint errors: they are what the player repairs), and `nf-test test`
 *   fails or lets a `catches_fault` station's fault through.
 *
 * Requires the pinned Nextflow, nf-test, Node and a build (pnpm build).
 * Levels whose stations run in a container (ADR 0034) also need Apptainer: the
 * stations image is built first. Without Apptainer they are skipped, except on
 * CI (CI=true), where that is a failure.
 *
 * Usage: node conformance/check-local-levels.ts [level.yaml...]
 *        NEXTFLOW=/path/to/nextflow NF_TEST=/path/to/nf-test node conformance/check-local-levels.ts
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Level } from "../packages/levels/dist/index.js";
import { formatIssue, loadPack } from "../packages/levels/dist/node.js";
import { FAULTY_STATION_ENV } from "../packages/stations/dist/index.js";
import { evaluateChecks } from "../packages/cli/dist/checks.js";
import { needsImage, writeExercise } from "../packages/cli/dist/exercise.js";
import { ensureImage, type ImageResult } from "../packages/cli/dist/image.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const nfTest = process.env["NF_TEST"] ?? "nf-test";
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };

function run(command: string, args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  const result = spawnSync(command, args, { cwd, env: { ...env, ...extraEnv }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (result.error !== undefined) throw new Error(`${command}: ${result.error.message}`);
  return { exit: result.status ?? -1, stdout: result.stdout, stderr: result.stderr };
}

function lint(dir: string): { errors: number; warnings: string[] } {
  const result = run(nextflow, ["lint", "-o", "json", "."], dir);
  const report = JSON.parse(result.stdout) as {
    summary: { errors: number };
    warnings: { filename: string; startLine: number; message: string }[];
  };
  return { errors: report.summary.errors, warnings: report.warnings.map((w) => `${w.filename}:${w.startLine}: ${w.message}`) };
}

function faults(level: Level): string[] {
  return level.checks.flatMap((check) => ("catches_fault" in check ? [check.catches_fault] : []));
}

async function check(level: Level): Promise<string[]> {
  const problems: string[] = [];
  for (const code of ["solution", "starter"] as const) {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-local-")));
    try {
      await writeExercise(level, dir, "en", code);
      const linted = lint(dir);
      const errorsAllowed = code === "starter" && level.kind === "fix";
      if (linted.errors > 0 && !errorsAllowed) problems.push(`${code}: nextflow lint reports ${linted.errors} error(s)`);
      if (code === "solution" && linted.warnings.length > 0) problems.push(`solution: nextflow lint warnings: ${linted.warnings.join("; ")}`);
      if (code === "solution") {
        const result = run(nextflow, ["-q", "run", "main.nf"], dir);
        const stdout = result.stdout.split(`${dir}/`).join("").replace(/\n$/, "");
        const script = readFileSync(join(dir, "main.nf"), "utf8");
        for (const f of evaluateChecks(level, script, { exit: result.exit, stdout: stdout === "" ? [] : stdout.split("\n") })) {
          problems.push(`solution: check ${f.check}: ${f.message.en}${result.exit === 0 ? "" : `\n${result.stderr}`}`);
        }
      }
      const tested = run(nfTest, ["test"], dir);
      if (code === "solution" && tested.exit !== 0) problems.push(`solution: nf-test fails\n${tested.stdout}`);
      // A fault caught means: the tests fail when the station is out of order.
      const missed = tested.exit !== 0 ? [] : faults(level).filter((station) => run(nfTest, ["test"], dir, { [FAULTY_STATION_ENV]: station }).exit === 0);
      if (code === "solution" && missed.length > 0) problems.push(`solution: nf-test passes with ${missed.join(", ")} out of order`);
      if (code === "starter" && tested.exit === 0 && missed.length === 0) problems.push("starter: nf-test passes and catches every fault, it should fail");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return problems;
}

const only = process.argv.slice(2).map((f) => resolve(f));
const pack = await loadPack(join(root, "levels"));
if (pack.issues.length > 0) throw new Error(pack.issues.map((i) => formatIssue(i.file, i.issue)).join("\n"));
let failed = 0;
let image: ImageResult | null = null;
for (const { file, level } of pack.levels) {
  if (level.mode !== "local") continue;
  if (only.length > 0 && !only.includes(join(root, "levels", file))) continue;
  if (needsImage(level)) {
    image ??= await ensureImage(() => console.log("building the stations image..."));
    if (image.status === "no-apptainer" && process.env["CI"] !== "true") {
      console.log(`skip  levels/${file} (needs Apptainer)`);
      continue;
    }
    if (image.status === "no-apptainer" || image.status === "failed") {
      console.log(`FAIL  levels/${file}\n      stations image: ${image.status}\n      ${image.output.replace(/\n/g, "\n      ")}`);
      failed++;
      continue;
    }
  }
  const problems = await check(level);
  console.log(`${problems.length === 0 ? "ok  " : "FAIL"}  levels/${file}`);
  for (const p of problems) console.log(`      ${p.replace(/\n/g, "\n      ")}`);
  if (problems.length > 0) failed++;
}
process.exitCode = failed === 0 ? 0 : 1;
