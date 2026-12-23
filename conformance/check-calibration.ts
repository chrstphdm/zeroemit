/** Act 6.7. Prove that both processes read the project asset from another directory. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseLevel } from "../packages/levels/dist/index.js";
import { writeExercise } from "../packages/cli/dist/exercise.js";

const source = new URL("../levels/act-06-in-the-field/07-probe-calibration.yaml", import.meta.url);
const parsed = parseLevel(readFileSync(source, "utf8"));
if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
const root = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-probes-")));
try {
  const project = join(root, "survey");
  const launch = join(root, "lab");
  mkdirSync(join(launch, "assets"), { recursive: true });
  await writeExercise(parsed.level, project, "en", "solution");
  const table = join("assets", "calibration.tsv");
  // A stale local copy must never override the kit bundled with the project.
  writeFileSync(join(launch, table), "probe\toffset\ndrone\t0\nlab\t0\n");
  const run = () => execFileSync(process.env["NEXTFLOW"] ?? "nextflow", ["-q", "run", join(project, "main.nf")], {
    cwd: launch, encoding: "utf8", env: { ...process.env, NXF_AGENT_MODE: "false", NXF_DISABLE_CHECK_LATEST: "true" },
  }).trim().split(/\r?\n/).sort();
  assert.deepEqual(run(), ["F01 36 36", "F02 20 20", "F03 15 15"]);
  // Reverse the row order and perturb each probe independently of the other.
  writeFileSync(join(project, table), "probe\toffset\nlab\t1\ndrone\t-1\n");
  assert.deepEqual(run(), ["F01 37 34", "F02 21 18", "F03 16 13"]);
  console.log("6.7: both stages follow the project table, even with a different launch directory and reversed rows.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
