/** Compare a deliberate exit 42 and one successful retry. No memory pressure, no SLURM job. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { run } from "../packages/sim/dist/index.js";

const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const pinned = readFileSync(new URL("../.nextflow-version", import.meta.url), "utf8").trim();
const source = readFileSync(new URL("retry/main.nf", import.meta.url), "utf8");
const cwd = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-retry-")));

function invoke(args: string[]) {
  const result = spawnSync(nextflow, args, {
    cwd, encoding: "utf8", timeout: 180_000,
    env: { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" },
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result;
}

try {
  const version = invoke(["-v"]);
  assert.equal(/version (\d+\.\d+\.\d+)\b/.exec(version.stdout + version.stderr)?.[1], pinned);
  writeFileSync(join(cwd, "main.nf"), source);
  writeFileSync(join(cwd, "nextflow.config"), `process.executor = 'local'
executor.memory = '8 GB'
trace {
    enabled = true
    file = 'attempts.tsv'
    fields = 'task_id,name,status,exit,attempt,memory'
}
`);
  invoke(["lint", "main.nf"]);
  const native = invoke(["-q", "run", "main.nf"]);
  const [header, ...rows] = readFileSync(join(cwd, "attempts.tsv"), "utf8").trim().split(/\r?\n/);
  assert.equal(header, "task_id\tname\tstatus\texit\tattempt\tmemory");
  const attempts = rows.map((row) => row.split("\t"));
  assert.deepEqual(attempts, [
    ["1", "REPORT (1)", "FAILED", "42", "1", "4 GB"],
    ["2", "REPORT (1)", "COMPLETED", "0", "2", "8 GB"],
  ]);
  const work = join(cwd, "work");
  const readings = readdirSync(work, { recursive: true, encoding: "utf8" })
    .filter((name) => basename(name) === "reading.txt")
    .map((name) => readFileSync(join(work, name), "utf8")).sort();
  assert.deepEqual(readings, ["A01:1:1:4 GB\n", "A01:1:2:8 GB\n"]);
  assert.equal(native.stdout.trim(), readings[1]!.trim());

  // A fixed pure capability for this fixture. Both attempts meet the working
  // set so this run tests actual non-zero status handling, not a game failure.
  const calls: string[] = [];
  const result = run(source, {
    files: { "nextflow.config": "profiles { cluster { process.executor = 'slurm' } }" },
    launch: { profile: ["cluster"] },
    infrastructure: { model: "slurm", cpus: 1, memory: "8 GB", minimumTaskMemory: "4 GB" },
    taskExecutor({ script }) {
      const match = /^echo '(A01:\d+:([12]):\d+ GB)' > reading\.txt\s+if \[ \2 -eq 1 \]; then exit 42; fi$/.exec(script.trim());
      assert(match, script);
      const content = match[1] + "\n";
      calls.push(content);
      if (match[2] === "1") return { kind: "error", message: "Intentional exit", exitCode: 42 };
      return { kind: "success", files: { "reading.txt": content }, exitCode: 0 };
    },
  });
  assert.equal(result.status, "success", JSON.stringify(result.error ?? result.diagnostics));
  assert.deepEqual(calls, readings);
  const settings = result.taskSchedules![0]!.taskSettings;
  assert.deepEqual(result.taskDiagnostics!.map((task, index) => {
    const values = settings[task.task]!;
    return [String(task.task), task.process + " (" + calls[index]!.split(":")[1] + ")", task.state === "success" ? "COMPLETED" : "FAILED",
      String(task.exitCode), String(values["attempt"]), Number(values["memory"]) / 1024 ** 3 + " GB"];
  }), attempts);
  assert.deepEqual(result.producedFiles!.map((file) => file.content), [readings[1]]);
  assert.deepEqual(result.stdout, [native.stdout.trim()]);
  console.log(`Nextflow ${pinned} and simulator agree: one retry, 4 GB then 8 GB, only the successful reading emitted.`);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
