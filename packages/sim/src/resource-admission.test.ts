import { describe, expect, it } from "vitest";
import { run, type RunOptions } from "./run.js";
import type { TaskExecutor } from "./runtime/path-process.js";

const executor: TaskExecutor = ({ script }) => {
  const m = /^echo '([^']*)' > (\S+)$/.exec(script);
  return m === null ? { kind: "unsupported", message: script } : { kind: "success", files: { [m[2]!]: `${m[1]}\n` } };
};

const proc = (name: string, directives: string) => `process ${name} {\n${directives}\n input:\n val x\n output:\n path 'r.txt'\n script:\n "echo '${name} \${x}' > r.txt"\n}\n`;
const world = (cpus: number, memory = "8 GB"): RunOptions["infrastructure"] => ({ model: "local", cpus, memory });

function play(source: string, infrastructure?: RunOptions["infrastructure"], seed = 0) {
  return run(source, { taskExecutor: executor, seed, ...(infrastructure === undefined ? {} : { infrastructure }) });
}

describe("resource admission with a simulated workstation (ADR 0029)", () => {
  const three = `${proc("P", "cpus 2")}workflow { P(channel.of('a', 'b', 'c')).view { f -> f.text.trim() } }\n`;

  it("reports an unrepresentable workstation size without throwing out of run", () => {
    const result = play(three, world(4, "8192 TB"));
    expect(result.status).toBe("error");
    expect(result.error?.kind).toBe("unsupported");
    expect(result.error?.message).toContain("memory quantity");
    expect(result.stdout).toEqual([]);
  });

  it("reports invalid workstation memory text before scheduling any task", () => {
    const result = play(three, world(4, "lots"));
    expect(result.status).toBe("error");
    expect(result.error).toMatchObject({ kind: "script", message: "Not a valid FileSize value: 'lots'" });
    expect(result.taskSchedules).toEqual([]);
  });

  it("shares the workstation's memory between processes", () => {
    const source = `${proc("P", "memory '3 GB'")}${proc("Q", "memory '3 GB'")}workflow {
      P(channel.of('a')).view { f -> f.text.trim() }
      Q(channel.of('b')).view { f -> f.text.trim() }
    }\n`;
    const starts = (memory: string) => {
      const result = play(source, world(4, memory));
      expect(result.status).toBe("success");
      expect([...result.viewLines].sort()).toEqual(["P a", "Q b"]);
      return result.taskSchedules!.flatMap((s) => s.events.filter((e) => e.phase === "start").map((e) => e.time)).sort();
    };
    expect(starts("4 GB")).toEqual([0, 1000]);
    expect(starts("6 GB")).toEqual([0, 0]);
  });

  it("keeps memory reserved until the running task finishes", () => {
    const source = `${proc("P", "memory '3 GB'")}workflow { P(channel.of('a', 'b')) }\n`;
    const result = play(source, world(4, "4 GB"));
    expect(result.status).toBe("success");
    expect(result.taskSchedules![0]!.events.map((e) => [e.phase, e.time])).toEqual([
      ["start", 0], ["finish", 1000], ["start", 1000], ["finish", 2000],
    ]);
  });

  it("starts only the tasks that fit and starts the others when CPUs are free, in simulated time", () => {
    const result = play(three, world(4));
    expect(result.status).toBe("success");
    const events = result.taskSchedules![0]!.events;
    expect(events.map((e) => `${e.phase}@${e.time} active=${e.active}`)).toEqual([
      "start@0 active=1",
      "start@0 active=2",
      "finish@1000 active=1",
      "start@1000 active=2",
      "finish@1000 active=1",
      "finish@2000 active=0",
    ]);
  });

  it("makes processes compete for the same CPUs", () => {
    const source = `${proc("P", "cpus 3")}${proc("Q", "cpus 3")}workflow { P(channel.of('a')).view { f -> f.text.trim() }\n Q(channel.of('b')).view { f -> f.text.trim() } }\n`;
    const result = play(source, world(4));
    const starts = result.taskSchedules!.flatMap((s) => s.events.filter((e) => e.phase === "start").map((e) => [s.process, e.time]));
    expect(starts.sort()).toEqual([["P", 0], ["Q", 1000]].sort());
  });

  it("gives the same run for the same seed", () => {
    const a = play(three, world(4), 3);
    const b = play(three, world(4), 3);
    expect(b.stdout).toEqual(a.stdout);
    expect(b.taskSchedules).toEqual(a.taskSchedules);
  });

  it("fails like Nextflow when a task asks for more than the workstation has", () => {
    const cpus = play(`${proc("P", "cpus 12")}workflow { P(channel.of('a')) }\n`, world(8));
    expect(cpus.error?.kind).toBe("script");
    expect(cpus.error?.message).toContain("Task requirement exceeds available CPUs -- req: 12; avail: 8");
    const memory = play(`${proc("P", "memory '6 GB'")}workflow { P(channel.of('a')) }\n`, world(8, "4 GB"));
    expect(memory.error?.kind).toBe("script");
    expect(memory.error?.message).toContain("Task requirement exceeds available memory -- req: 6 GB; avail: 4 GB");
  });

  it("reads the requirements of a dynamic directive", () => {
    const source = `${proc("P", "cpus { 2 * task.index }")}workflow { P(channel.of('a', 'b')).view { f -> f.text.trim() } }\n`;
    expect(play(source, world(4)).error).toBeNull();
    expect(play(source, world(3)).error?.message).toContain("req: 4; avail: 3");
  });

  it.each([0, NaN, 1.5, 1025])("rejects an invalid CPU capacity (%s) before scheduling", (cpus) => {
    const result = play(three, world(cpus));
    expect(result.status).toBe("error");
    expect(result.taskSchedules).toEqual([]);
  });

  it("admits a task that uses the entire workstation via process defaults", () => {
    const source = `${proc("P", "")}workflow { P(channel.of('a')) }\n`;
    const result = run(source, {
      infrastructure: world(8, "4 GB")!,
      files: { "nextflow.config": "process.cpus = 8\nprocess.memory = '4 GB'\n" },
      taskExecutor: executor,
    });
    expect(result.status).toBe("success");
    expect(result.taskSchedules![0]!.taskSettings[1]).toMatchObject({ cpus: 8, memory: 4 * 1024 ** 3 });
  });

  it("checks a tagged task against the selected profile before running it", () => {
    const source = `${proc("P", "tag 'batch'\n memory '1 GB'")}workflow { P(channel.of('a')) }\n`;
    const result = run(source, {
      infrastructure: world(8, "4 GB")!,
      files: { "nextflow.config": "profiles { small { process { withName: P { memory = '4.5 GB' } } } }" },
      launch: { profile: ["small"] },
      taskExecutor: () => { throw new Error("Task should not run"); },
    });
    expect(result.error?.message).toContain("Error executing process > 'P (batch)'");
    expect(result.error?.message).toContain("memory -- req: 4.5 GB; avail: 4 GB");
  });

  it("refuses the second task only after the first releases its slot", () => {
    const source = `${proc("P", "maxForks 1\n cpus { 5 * task.index }")}workflow { P(channel.of('a', 'b')) }\n`;
    const result = play(source, world(8));
    expect(result.error?.message).toContain("Error executing process > 'P (2)'");
    expect(result.error?.message).toContain("CPUs -- req: 10; avail: 8");
    expect(result.taskSchedules![0]!.events.map(e => e.phase)).toEqual(["start", "finish"]);
  });

  it("changes nothing without infrastructure: no limit, no clock", () => {
    const result = play(three);
    expect(result.status).toBe("success");
    expect(result.taskSchedules![0]!.events.every((e) => e.time === undefined)).toBe(true);
  });
});
