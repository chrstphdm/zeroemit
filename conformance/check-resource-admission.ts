/** Compare local executor admission with the simulator, including files written before a refusal (ADR 0029). */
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
  const cases = [
    { name: "cpus", directive: "cpus 12", resource: "CPUs" },
    { name: "memory", directive: "memory '6 GB'", resource: "memory" },
    { name: "exact", directive: "cpus 8\n    memory '4 GB'", simulatedWrites: 1 },
    { name: "second", directive: "maxForks 1\n    cpus { 5 * task.index }", resource: "CPUs", simulatedWrites: 1, two: true },
    {
      name: "profile", directive: "tag 'batch'\n    memory '1 GB'", resource: "memory",
      config: `profiles {
    small {
        process {
            withName: P {
                memory = '4.5 GB'
            }
        }
    }
}
`,
    },
  ];
  for (const { name, directive, config, resource, two, simulatedWrites = 0 } of cases) {
    const cwd = mkdtempSync(join(root, name));
    const script = `process P {
    ${directive}
    input:
    val x
    output:
    path 'r.txt'
    script:
    "echo 'P \${x}' > r.txt"
}

workflow { P(channel.of(${two ? "'a', 'b'" : "'a'"})) }
`;
    writeFileSync(join(cwd, "main.nf"), script);
    writeFileSync(join(cwd, "nextflow.config"), `process.executor = 'local'
executor.cpus = 8
executor.memory = '4 GB'
${config ?? ""}
`);
    invoke(cwd, ["lint", "main.nf"]);
    const profile = config ? ["-profile", "small"] : [];
    const output = invoke(cwd, ["-q", "run", "main.nf", ...profile], resource ? 1 : 0);
    const files = readdirSync(join(cwd, "work"), { recursive: true, encoding: "utf8" });
    const native = files.filter((file) => basename(file) === "r.txt")
      .map((file) => readFileSync(join(cwd, "work", file), "utf8"));
    const expected = simulatedWrites ? ["P a\n"] : [];
    // ADR 0029: rejecting P (2) can abort the native run before P (1) is submitted.
    // Even when P (1) wrote its file, its task need not have completed.
    if (name !== "second" || native.length !== 0) assert.deepEqual(native, expected, output);

    // The level supplies the simulated host. Only task configuration belongs to the player.
    const simulated: string[] = [];
    const result = run(script, {
      infrastructure: { model: "local", cpus: 8, memory: "4 GB" },
      ...(config ? { files: { "nextflow.config": config }, launch: { profile: ["small"] } } : {}),
      taskExecutor: ({ script }) => {
        const match = /^echo '(P [ab])' > r\.txt$/.exec(script);
        assert(match, script);
        const text = match[1]! + "\n";
        simulated.push(text);
        return { kind: "success", files: { "r.txt": text } };
      },
    });
    assert.deepEqual(simulated, expected, result.error?.message);
    if (resource) {
      const refusal = /Error executing process > 'P \([^)]+\)'\n\nCaused by:\n  Task requirement exceeds available [^\n]+/.exec(output);
      assert(refusal && refusal[0].includes(`available ${resource} --`), output);
      if (name === "second") {
        assert.equal(refusal[0], "Error executing process > 'P (2)'\n\nCaused by:\n  Task requirement exceeds available CPUs -- req: 10; avail: 8");
      }
      assert.equal(result.error?.kind, "script", result.error?.message);
      // Only the simulator appends a teaching hint after the cause.
      assert.equal(result.error.message.split("\n", 4).join("\n"), refusal[0]);
    } else {
      assert.equal(result.status, "success", result.error?.message);
    }
    console.log(`Nextflow ${pinned} ${name}: ${native.length} native file(s), ${simulated.length} simulated file(s), ${resource ?? "no"} refusal.`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
