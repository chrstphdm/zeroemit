import { describe, expect, it, vi } from "vitest";
import { run, type TaskExecutor } from "./index.js";

const files = { "a/part.txt": "a", "b/part.txt": "b", "c/part.txt": "c", "a/other.txt": "d" };
const first = "file('a/part.txt')";
const all = "file('c/part.txt'), file('a/part.txt'), file('b/part.txt')";
const source = (pattern: string | null, input: string, directive = "") => `process JOIN {
    ${directive}
    input:
    path pieces${pattern === null ? "" : `, stageAs: '${pattern}'`}
    val label
    output:
    path 'result.txt'
    script:
    "join \${label} \${pieces}"
}
workflow {
    JOIN(${input}, channel.of('batch')).view { f -> f.text }
}
`;
const executor: TaskExecutor = request => {
  const names = request.script.split(" ").slice(2);
  return { kind: "success", files: { "result.txt": names.map(name => request.files[name]).join("") } };
};

describe("process path inputs with several staged files", () => {
  it("uses the ordered list and the second input once and preserves both trace parents", () => {
    for (let seed = 0; seed < 20; seed++) {
      const result = run(source("renamed*.txt", `channel.of(${all}).collect()`), {
        files, seed, taskExecutor: executor,
        ...(seed % 2 ? { infrastructure: { model: "local", cpus: 2, memory: "1 GB" } } : {}),
      });
      expect(result.error).toBeNull();
      expect(result.stdout).toEqual(["cab"]);
      const inputPaths = ["/launch/c/part.txt", "/launch/a/part.txt", "/launch/b/part.txt"];
      expect(result.taskDiagnostics).toMatchObject([{
        inputPaths, staged: ["renamed1.txt", "renamed2.txt", "renamed3.txt"],
        command: "join batch renamed1.txt renamed2.txt renamed3.txt\n",
      }]);
      expect(result.producedFiles).toMatchObject([{ inputPaths, resource: { value: "batch", mode: "queue" } }]);
      const emission = result.trace.events.find(e => e.type === "emit" && e.item === result.producedFiles![0]!.item);
      expect(emission?.type === "emit" && emission.parents).toHaveLength(2);
    }
  });

  it.each([
    ["renamed*.txt", first, "renamed.txt", "a"],
    ["renamed*.txt", `[${first}]`, "renamed.txt", "a"],
    ["renamed?.txt", first, "renamed1.txt", "a"],
    ["renamed??.txt", `[${all}]`, "renamed01.txt renamed02.txt renamed03.txt", "cab"],
    ["fixed.txt", `[${all}]`, "fixed.txt1 fixed.txt2 fixed.txt3", "cab"],
    ["*", `[${first}, file('a/other.txt')]`, "part.txt other.txt", "ad"],
    [null, `[${first}, ${first}]`, "part.txt part.txt", "aa"],
  ])("stages %s with %s", (pattern, items, names, content) => {
    const result = run(source(pattern, `channel.of(${items})`), { files, taskExecutor: executor });
    expect(result.error).toBeNull();
    expect(result.stdout).toEqual([content]);
    expect(result.taskDiagnostics![0]!.command).toBe(`join batch ${names}\n`);
  });

  it.each([
    [null, `[${all}]`, "script", "input file name collision"],
    ["*", `[${all}]`, "script", "input file name collision"],
    ["part*.txt", `[[id:1], ${first}]`, "script", "Not a valid path value type"],
    ["part*.txt", "[]", "unsupported", "empty list"],
    ["part*.txt", `[[${first}]]`, "unsupported", "flat list"],
    ["../out*", first, "unsupported", "stageAs"],
    ["mixed*?", first, "unsupported", "stageAs"],
    ["folder/*", first, "unsupported", "stageAs"],
    ["result*.txt", first, "unsupported", "distinct from output"],
  ])("does not submit %s with %s", (pattern, items, kind, message) => {
    const taskExecutor = vi.fn(executor);
    const result = run(source(pattern, `channel.of(${items})`), { files, taskExecutor });
    expect(result.error?.kind).toBe(kind);
    expect(result.error?.message).toContain(message);
    expect(taskExecutor).not.toHaveBeenCalled();
    expect(result.producedFiles).toEqual([]);
  });

  it("refuses dynamic settings on renamed inputs until their values are verified", () => {
    const result = run(source("piece*.txt", `channel.of(${first})`, "cpus { 1 }"), { files, taskExecutor: executor });
    expect(result.error?.kind).toBe("unsupported");
    expect(result.error?.message).toContain("Dynamic directives");
  });
});
