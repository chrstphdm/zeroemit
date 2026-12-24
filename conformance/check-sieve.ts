// Compare the campaign mission with alternate launch parameters in native Nextflow.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { levelFiles } from "../packages/levels/dist/index.js";
import { loadLevelFile, writeLevelFiles } from "../packages/levels/dist/node.js";
import { run } from "../packages/sim/dist/index.js";
import { executeStationTask } from "../packages/stations/dist/index.js";

const parsed = await loadLevelFile(join(import.meta.dirname, "../levels/act-05-the-treatment-chain/03-sieve-on-demand.yaml"));
if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
const { level } = parsed;
const root = join(import.meta.dirname, "..");
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };
const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const pinned = readFileSync(join(root, ".nextflow-version"), "utf8").trim();
assert(execFileSync(nextflow, ["-v"], { env, encoding: "utf8" }).includes(`version ${pinned}`));

for (const [code, params] of [
  ["starter", level.launch!.params!],
  ["solution", level.launch!.params!],
  ["solution", {}],
  ["solution", { budget: 2 }],
  ["solution", { budget: 3 }],
  ["solution", { threshold: 40, budget: 3 }],
] as const) {
  const cwd = mkdtempSync(join(tmpdir(), "zeroemit-sieve-"));
  try {
    await writeLevelFiles(level, code, cwd);
    mkdirSync(join(cwd, "bin"));
    writeFileSync(join(cwd, "bin/station"), '#!/bin/sh\nexec "$NODE_BIN" "$STATION_MAIN" "$@"\n', { mode: 0o755 });
    const options = {
      cwd, encoding: "utf8",
      env: { ...env, NODE_BIN: process.execPath, STATION_MAIN: join(root, "packages/stations/dist/main.js") },
    } as const;
    execFileSync(nextflow, ["lint", "main.nf"], options);
    const args = Object.entries(params).flatMap(([name, value]) => ["--" + name, String(value)]);
    const stdout = execFileSync(nextflow, ["-q", "run", "main.nf", ...args], options);
    const files = Object.fromEntries(levelFiles(level, code));
    const result = run(files["main.nf"]!, { files, launch: { params }, taskExecutor: executeStationTask });
    assert.equal(result.status, "success");
    assert.deepEqual(result.stdout.toSorted(), stdout.trim().split("\n").sort());
    const work = join(cwd, "work");
    const readings = readdirSync(work, { recursive: true, encoding: "utf8" })
      .filter((name) => name.endsWith("/treated.json"))
      .map((name) => readFileSync(join(work, name), "utf8"));
    assert.deepEqual(result.producedFiles?.map((file) => file.content).sort(), readings.sort());
    console.log(code, args.join(" "), readings.length, "matching files");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
}
