/** Observe local input names, symlink targets and command text before comparing with the simulator. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { run } from "../packages/sim/dist/index.js";

const nextflow = process.env["NEXTFLOW"] ?? "nextflow";
const pinned = readFileSync(new URL("../.nextflow-version", import.meta.url), "utf8").trim();
const env = { ...process.env, NXF_AGENT_MODE: "false", NXF_ANSI_LOG: "false" };

function invoke(cwd: string, args: string[], status = 0): string {
  const result = spawnSync(nextflow, args, { cwd, env, encoding: "utf8", timeout: 180_000 });
  if (result.error) throw result.error;
  const output = result.stdout + "\n" + result.stderr;
  assert.equal(result.status, status, output);
  return output;
}

const files = { "a/part.txt": "a", "b/part.txt": "b", "c/part.txt": "c", "a/other.txt": "d" };
const one = "file('a/part.txt')";
const three = "file('c/part.txt'), file('a/part.txt'), file('b/part.txt')";
const cases = [
  { pattern: "part*.txt", source: `channel.of(${three}).collect()` },
  { pattern: "part*.txt", source: `channel.of(${one})` },
  { pattern: "part?.txt", source: `channel.of([${one}])` },
  { pattern: "part??.txt", source: `channel.of([${three}])` },
  { pattern: "fixed.txt", source: `channel.of([${three}])` },
  { pattern: "*", source: `channel.of([${one}, file('a/other.txt')])` },
  { pattern: null, source: `channel.of([${one}, ${one}])` },
  { pattern: null, source: `channel.of([${three}])`, error: "input file name collision" },
  { pattern: "part*.txt", source: `channel.of([[id:1], ${one}])`, error: "Not a valid path value type" },
];

const root = realpathSync(mkdtempSync(join(tmpdir(), "zeroemit-stage-")));
try {
  const version = invoke(root, ["-v"]);
  assert.equal(/version (\d+\.\d+\.\d+)\b/.exec(version)?.[1], pinned, version);
  for (const { pattern, source, error } of cases) {
    const cwd = mkdtempSync(join(root, "case-"));
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), content);
    }
    const script = `process JOIN {
    input:
    path pieces${pattern ? `, stageAs: '${pattern}'` : ""}
    val label
    output:
    path 'result.txt'
    script:
    "echo \${label} \${pieces} > result.txt && cat \${pieces} >> result.txt"
}

workflow {
    JOIN(${source}, channel.of('batch')).view { f -> f.text }
}
`;
    writeFileSync(join(cwd, "main.nf"), script);
    assert.doesNotMatch(invoke(cwd, ["lint", "main.nf"]), /Warn |Error /);
    const output = invoke(cwd, ["-q", "run", "main.nf"], error ? 1 : 0);
    const work = join(cwd, "work");
    const tasks = readdirSync(work, { recursive: true, encoding: "utf8" }).filter(path => basename(path) === ".command.sh");
    if (error) {
      assert.equal(tasks.length, 0, output);
      const cause = output.split("\n").find(line => line.includes(error))?.trim();
      assert(cause, output);
      const result = run(script, { files, taskExecutor: () => assert.fail("Task ran after invalid staging") });
      assert.equal(result.error?.kind, "script");
      assert(result.error.message.includes(cause.replaceAll(cwd + "/", "/launch/")), result.error.message);
    } else {
      assert.equal(tasks.length, 1, output);
      const dir = dirname(join(work, tasks[0]!));
      const command = readFileSync(join(dir, ".command.sh"), "utf8").split("\n")[1]!;
      const names = /^echo batch (.+) > result\.txt/.exec(command)![1]!.split(" ");
      const paths = names.map(name => "/launch/" + relative(cwd, realpathSync(join(dir, name))));
      const staged = Object.fromEntries(names.map(name => [name, readFileSync(join(dir, name), "utf8")]));
      const expected = readFileSync(join(dir, "result.txt"), "utf8");
      const result = run(script, { files, taskExecutor: request => {
        assert.equal(request.script, command);
        assert.deepEqual({ ...request.files }, staged);
        return { kind: "success", files: { "result.txt": expected } };
      } });
      assert.equal(result.error, null);
      assert.equal(result.producedFiles?.length, 1);
      const product = result.producedFiles![0]!;
      assert.deepEqual(product.inputPaths ?? [product.input], paths);
      assert.deepEqual(result.taskDiagnostics?.[0]?.staged, [...new Set(names)]);
    }
    console.log(`Nextflow ${pinned} matched ${source} with ${pattern ?? "original names"}.`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
