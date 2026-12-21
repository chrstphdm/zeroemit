/** Compare local executor refusals with the simulator before either task runs. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { run } from "../packages/sim/dist/index.js";

const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };
const pinned = readFileSync(new URL("../.nextflow-version", import.meta.url), "utf8").trim();

function invoke(cwd: string, args: string[], status = 0): string {
  const result = spawnSync(nextflow, args, { cwd, env, encoding: "utf8", timeout: 180_000 });
  if (result.error) throw result.error;
  const output = result.stdout + "\n" + result.stderr;
  assert.equal(result.status, status, output);
  return output;
}

const root = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-admission-")));
try {
  const version = invoke(root, ["-v"]);
  assert.equal(/version (\d+\.\d+\.\d+)\b/.exec(version)?.[1], pinned, version);
  for (const { directive, memory, resource } of [
    { directive: "cpus 12", memory: "8 GB", resource: "CPUs" },
    { directive: "memory '6 GB'", memory: "4 GB", resource: "memory" },
  ]) {
    const cwd = mkdtempSync(join(root, resource));
    const script = `process P {
    ${directive}
    input:
    val x
    output:
    path 'r.txt'
    script:
    "echo 'P \${x}' > r.txt"
}

workflow { P(channel.of('a')) }
`;
    writeFileSync(join(cwd, "main.nf"), script);
    writeFileSync(join(cwd, "nextflow.config"), `process.executor = 'local'
executor.cpus = 8
executor.memory = '${memory}'
`);
    invoke(cwd, ["lint", "main.nf"]);
    const output = invoke(cwd, ["-q", "run", "main.nf"], 1);
    const refusal = /Error executing process > 'P \(1\)'\n\nCaused by:\n  Task requirement exceeds available [^\n]+/.exec(output);
    assert(refusal && refusal[0].includes(`available ${resource} --`), output);
    const files = readdirSync(join(cwd, "work"), { recursive: true, encoding: "utf8" });
    assert(!files.some((file) => basename(file) === "r.txt"), "Nextflow ran the task");

    const result = run(script, {
      infrastructure: { model: "local", cpus: 8, memory },
      taskExecutor: () => assert.fail("The simulator ran the task"),
    });
    assert.equal(result.error?.kind, "script");
    // Only the simulator appends a teaching hint after the cause.
    assert.equal(result.error.message.split("\n", 4).join("\n"), refusal[0]);
    console.log(`Nextflow ${pinned} and simulator both refused ${directive}.`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
