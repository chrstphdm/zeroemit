import { describe, expect, it, vi } from "vitest";
import { run, type RunOptions, type TaskExecutor } from "./index.js";

const profile = "profiles { cluster { process.executor = 'slurm' } }";
const options: RunOptions = {
  files: { "nextflow.config": profile },
  launch: { profile: ["cluster"] },
  infrastructure: { model: "slurm", cpus: 2, memory: "8 GB", minimumTaskMemory: "6 GB" },
};
const program = `process REPORT {
    errorStrategy 'retry'
    maxRetries 1
    memory { 4.GB * task.attempt }
    input:
    val id
    output:
    path 'reading.txt'
    script:
    "record \${id}:\${task.index}:\${task.attempt}:\${task.memory}"
}
workflow {
    REPORT(channel.of('a')).view { f -> f.text }
}
`;
const record: TaskExecutor = ({ script }) => ({ kind: "success", files: { "reading.txt": script } });
const play = (source = program, taskExecutor: TaskExecutor = record) => run(source, { ...options, taskExecutor });

describe("one static retry in a simulated SLURM queue", () => {
  it("releases the first reservation, updates task.attempt and publishes only the successful output", () => {
    const execute = vi.fn(record);
    const result = play(program, execute);
    expect(result.error).toBeNull();
    expect(result.stdout).toEqual(["record a:1:2:8 GB"]);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(result.taskDiagnostics).toMatchObject([{ task: 2, state: "success" }]);
    expect(result.producedFiles).toMatchObject([{ input: "val:a", content: result.stdout[0] }]);
    const schedule = result.taskSchedules![0]!;
    expect(schedule.taskSettings).toMatchObject({
      1: { attempt: 1, memory: 4 * 1024 ** 3 },
      2: { attempt: 2, memory: 8 * 1024 ** 3 },
    });
    expect(schedule.events.map((e) => [e.task, e.phase, e.time, e.active])).toEqual([
      [1, "start", 0, 1], [1, "error", 1000, 0], [2, "start", 1000, 1], [2, "finish", 2000, 0],
    ]);
  });

  it("returns a shared queue slot on failure before attempting the retry", () => {
    const result = run(program.replace("of('a')", "of('a', 'b')"), {
      ...options, taskExecutor: record,
      files: { "nextflow.config": profile.replace("cluster {", "cluster { executor.queueSize = 1\n") },
    });
    expect(result.stdout.sort()).toEqual(["record a:1:2:8 GB", "record b:2:2:8 GB"]);
    const starts = result.taskSchedules![0]!.events.filter((e) => e.phase === "start");
    expect(starts.map((e) => [e.time, e.active])).toEqual([[0, 1], [1000, 1], [2000, 1], [3000, 1]]);
  });

  it("keeps inputs and indices paired, reserving all memory for each retry", () => {
    const result = play(program.replace("of('a')", "of('a', 'b')"));
    expect(result.stdout.sort()).toEqual(["record a:1:2:8 GB", "record b:2:2:8 GB"]);
    const starts = result.taskSchedules![0]!.events.filter((e) => e.phase === "start");
    expect(starts.map((e) => [e.time, e.active])).toEqual([[0, 1], [0, 2], [1000, 1], [2000, 1]]);
  });

  it("does not retry a successful task or an immediate admission refusal", () => {
    const fits = play(program.replace("4.GB * task.attempt", "6.GB"));
    expect(fits.stdout).toEqual(["record a:1:1:6 GB"]);
    expect(fits.taskSchedules![0]!.events.map((e) => e.phase)).toEqual(["start", "finish"]);
    const tooBig = play(program.replace("4.GB", "9.GB"));
    expect(tooBig.error?.kind).toBe("simulation");
    expect(tooBig.taskSchedules![0]!.events).toEqual([]);
  });

  it("stops after the second shortfall, or after the first by default", () => {
    for (const [source, count] of [
      [program.replace("4.GB * task.attempt", "4.GB"), 2],
      [program.replace("errorStrategy 'retry'", ""), 1],
    ] as const) {
      const result = play(source);
      expect(result.error).toMatchObject({ kind: "simulation", message: expect.stringContaining("needs 6 GB") });
      expect(result.taskSchedules![0]!.events.filter((e) => e.phase === "error")).toHaveLength(count);
      expect(result.taskDiagnostics).toEqual([]);
      expect(result.producedFiles).toEqual([]);
      expect(result.stdout).toEqual([]);
    }
  });

  it("retries explicit non-zero exits only once, without retrying unsupported commands or missing outputs", () => {
    const source = program.replace("4.GB * task.attempt", "6.GB");
    const fail = vi.fn<TaskExecutor>(() => ({ kind: "error", message: "Intentional failure", exitCode: 42 }));
    const failed = play(source, fail);
    expect(fail).toHaveBeenCalledTimes(2);
    expect(failed.error).toMatchObject({ kind: "script", message: "Intentional failure" });
    expect(failed.taskDiagnostics!.map((task) => task.exitCode)).toEqual([42, 42]);
    for (const response of [
      { kind: "unsupported", message: "Unsupported command" },
      { kind: "error", message: "No exit status" },
      { kind: "success", files: {} },
    ] as const) {
      const execute = vi.fn<TaskExecutor>(() => response);
      expect(play(source, execute).status).toBe("error");
      expect(execute).toHaveBeenCalledTimes(1);
    }
  });

  it("refuses a larger retry limit, a dynamic strategy and an invalid working set", () => {
    expect(play(program.replace("maxRetries 1", "maxRetries 2")).error?.kind).toBe("unsupported");
    expect(play(program.replace("errorStrategy 'retry'", "errorStrategy { 'retry' }")).error?.kind).toBe("unsupported");
    expect(play(program.replace("errorStrategy 'retry'", "errorStrategy 'ignore'")).error?.kind).toBe("unsupported");
    for (const minimumTaskMemory of ["0 GB", "9 GB"]) {
      const result = run(program, { ...options, taskExecutor: record, infrastructure: { ...options.infrastructure!, minimumTaskMemory } });
      expect(result.error?.kind).toBe("simulation");
    }
    const local = run(program, { taskExecutor: record, infrastructure: { ...options.infrastructure!, model: "local" } });
    expect(local.error?.kind).toBe("simulation");
  });

  it("preserves the reservation-only scheduler when the level omits the minimum", () => {
    const result = run(program, { ...options, taskExecutor: record, infrastructure: { model: "slurm", cpus: 2, memory: "8 GB" } });
    expect(result.stdout).toEqual(["record a:1:1:4 GB"]);
    expect(result.taskSchedules![0]!.taskSettings[1]).not.toHaveProperty("attempt");
  });
});
