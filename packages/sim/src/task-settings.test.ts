import { describe, expect, it } from "vitest";
import { run } from "./run.js";
import type { TaskExecutor } from "./runtime/path-process.js";

const executor: TaskExecutor = ({ script }) => {
  const m = /^echo '([^']*)' > (\S+)$/.exec(script);
  return m === null ? { kind: "unsupported", message: script } : { kind: "success", files: { [m[2]!]: `${m[1]}\n` } };
};

const script = (directives: string, body: string) => `process P {\n${directives}\n input:\n val x\n output:\n path 'r.txt'\n script:\n "echo '${body}' > r.txt"\n}\nworkflow { P(channel.of('a', 'b')).view { f -> f.text.trim() } }\n`;

function play(source: string, files: Record<string, string> = {}) {
  return run(source, { files, taskExecutor: executor });
}

describe("task settings", () => {
  it("records what each task runs with", () => {
    const result = play(script("cpus { 2 * task.index }\n memory '1 GB'", "x"), { "nextflow.config": "process.time = 5.min" });
    expect(result.status).toBe("success");
    const schedule = result.taskSchedules![0]!;
    expect(Object.values(schedule.taskSettings)).toEqual([
      { cpus: 2, memory: 1024 ** 3, time: 300000, maxRetries: 1 },
      { cpus: 4, memory: 1024 ** 3, time: 300000, maxRetries: 1 },
    ]);
  });

  it("lets a selector of the configuration replace a closure", () => {
    const result = play(script("cpus { 8 }", "cpus=${task.cpus}"), { "nextflow.config": "process { withName: P { cpus = 2 } }" });
    expect(result.stdout.sort()).toEqual(["cpus=2", "cpus=2"]);
  });

  it("fails like Nextflow on a closure that gives a negative cpus or a fraction of a byte", () => {
    const negative = play(script("cpus { -1 }", "x"));
    expect(negative.error?.kind).toBe("script");
    expect(negative.error?.message).toBe("Directive 'cpus' cannot be a negative value - offending value: -1");
    const fraction = play(script("memory { 1.5 }", "x"));
    expect(fraction.error?.kind).toBe("script");
    expect(fraction.error?.message).toBe("Not a valid 'memory' value in process definition: 1.5");
  });

  it.each([
    ["`task.name`", "name=${task.name}", "", "task.name"],
    ["an unknown field", "x=${task.foo}", "", "task"],
    ["a setting only the configuration gives", "x", "process.maxForks = 2", "maxForks"],
    ["a closure on a directive it does not read", "x", "", "errorStrategy"],
    ["a boolean for cpus", "x", "", "cpus"],
    ["a zero quantity written as a text", "x", "", "memory"],
    ["a closure that reads itself", "x", "", "depends on itself"],
  ])("refuses %s with a message that guides", (_name, body, config, needle) => {
    const directives =
      needle === "errorStrategy" ? "errorStrategy { 'retry' }" : needle === "depends on itself" ? "cpus { task.cpus }" : needle === "cpus" ? "cpus { true }" : needle === "memory" ? "memory '0 GB'" : "";
    const result = play(script(directives, body), config === "" ? {} : { "nextflow.config": config });
    expect(result.status).toBe("error");
    expect(result.error?.kind).toBe("unsupported");
    expect(result.error?.message).toContain(needle);
  });
});
