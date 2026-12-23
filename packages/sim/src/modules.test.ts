import { expect, it } from "vitest";
import { run } from "./run.js";
import type { TaskExecutor } from "./runtime/path-process.js";

const source = "include { COPY } from './modules/copy'\nworkflow { COPY(channel.of('a')).view { f -> f.text } }\n";
const process = `process COPY {
    input:
    val x
    output:
    path 'out'
    script:
    "echo '\${x}' > out"
}
`;
const taskExecutor: TaskExecutor = ({ script }) => ({ kind: "success", files: { out: script } });
const path = "modules/copy.nf";
const files = { [path]: process };

it("links a supplied process before wiring the workflow", () => {
  const result = run(source, { files, taskExecutor });
  expect(result.status).toBe("success");
  expect(result.viewLines).toEqual(["echo 'a' > out"]);
  expect(result.taskDiagnostics?.[0]?.process).toBe("COPY");
  expect(run(source, { taskExecutor }).error?.kind).toBe("unsupported");
});

it.each(["../copy", "/modules/copy", "./modules/../copy", "./modules/copy.nf", "https://example.org/copy"])(
  "rejects a module outside the bundled subset: %s", candidate => {
    const runResult = run(source.replace("./modules/copy", candidate), { files, taskExecutor });
    expect(runResult.error).toMatchObject({ kind: "unsupported", line: 1 });
    expect(runResult.taskDiagnostics).toEqual([]);
  },
);

it("does not import helpers, aliases, nested modules, mismatched names or inherited files", () => {
  for (const text of [process.replace("COPY", "OTHER"), process + "def helper() { return 1 }\n",
    "include { H } from './modules/h'\n" + process, process + process.replace("COPY", "MORE")]) {
    expect(run(source, { files: { [path]: text }, taskExecutor }).error?.kind).toBe("unsupported");
  }
  expect(run(source, { files: Object.create(files), taskExecutor }).error?.kind).toBe("unsupported");
  expect(run(source.replace("{ COPY }", "{ X as COPY }"), { files, taskExecutor }).error?.kind).toBe("unsupported");
});
