import { describe, expect, it, vi } from "vitest";
import { resolveExecutor, run, type RunOptions, type TaskExecutor } from "./index.js";

const configuration = `
profiles {
  standard { process.executor = 'local' }
  cluster {
    process.executor = 'slurm'
    process.cpus = 2
    process.memory = '2 GB'
  }
}
`;
const readProcess = `
process READ {
    input:
    path sample
    output:
    path 'reading.txt'
    script:
    "read \${sample}"
}
`;
const pipeline = `${readProcess}
workflow {
    READ(channel.fromPath('batch/*.txt')).view { f -> f.text.trim() }
}
`;
const taskExecutor: TaskExecutor = ({ script }) => ({ kind: "success", files: { "reading.txt": script } });
const options: RunOptions = {
  files: { "nextflow.config": configuration, "batch/a.txt": "", "batch/b.txt": "", "batch/c.txt": "" },
  launch: { profile: ["cluster"] },
  infrastructure: { model: "slurm", cpus: 4, memory: "8 GB" },
  taskExecutor,
};

describe("executor selected by profile (ADR 0028)", () => {
  it("uses the implicit standard profile only without explicit profiles", () => {
    const source = configuration
      .replace("standard { process.executor = 'local' }", "standard { process.executor = 'slurm' }")
      .replace("cluster {", "other { process.cpus = 2 }\n  cluster {");
    expect(resolveExecutor(source)).toBe("slurm");
    expect(resolveExecutor(source, ["other"])).toBe("local");
    expect(resolveExecutor(configuration)).toBe("local");
    expect(resolveExecutor(configuration, ["cluster"])).toBe("slurm");
    expect(resolveExecutor(configuration, ["cluster", "standard"])).toBe("local");
    expect(resolveExecutor("executor.name = 'slurm'")).toBe("slurm");
    expect(resolveExecutor("params.executor = 'slurm'")).toBe("local");
    expect(resolveExecutor("// process.executor = 'slurm'")).toBe("local");
    expect(() => resolveExecutor(configuration, ["missing"])).toThrow("Unknown configuration profile");
  });

  it.each([
    "process.executor = 'cloud'",
    "process.executor = null",
    "process { withName: READ { executor = 'local' } }",
    "process { withLabel: foo { executor = 'local' } }",
    "process.executor = 'local'\nexecutor.name = 'slurm'",
    "executor.queueSize = 1",
    "process.executor = 'local'\nexecutor.queueSize = 0",
    ...["-1", "1.5", "2147483648", "'3'", "true", "null", "[2]"].map(value =>
      `process.executor = 'slurm'\nexecutor.queueSize = ${value}`),
    "process.executor = 'slurm'\nexecutor.submitRateLimit = '2 sec'",
  ])("rejects unsupported dispatch before execution: %s", (source) => {
    const submit = vi.fn(taskExecutor);
    const result = run(pipeline, {
      ...options,
      launch: {},
      files: { ...options.files, "nextflow.config": source },
      taskExecutor: submit,
    });
    expect(result.error?.kind).toBe("unsupported");
    expect(submit).not.toHaveBeenCalled();
  });

  it("rejects an executor mismatch before wiring the network, even without a task", () => {
    for (const opts of [
      { ...options, launch: {} },
      { ...options, infrastructure: { model: "local", cpus: 2, memory: "4 GB" } } as const,
      { files: options.files!, launch: options.launch! },
    ]) {
      const submit = vi.fn(taskExecutor);
      const result = run("workflow { channel.of('a').view() }", { ...opts, taskExecutor: submit });
      expect(result.error).toMatchObject({ kind: "simulation", message: expect.stringContaining("SLURM") });
      expect(result.stdout).toEqual([]);
      expect(result.taskSchedules).toEqual([]);
      expect(result.simulatedExecutor).toBeUndefined();
      expect(submit).not.toHaveBeenCalled();
    }
  });
});

describe("one aggregate simulated SLURM queue (ADR 0029)", () => {
  const withCap = (size: number) => ({
    ...options.files,
    "nextflow.config": configuration.replace("cluster {", `cluster {\n    executor.queueSize = ${size}`),
  });

  it("shares the selected limit between processes and releases a slot after each finish", () => {
    const source = `${readProcess}
${readProcess.replace("READ", "COPY")}
workflow {
    COPY(channel.fromPath('batch/*.txt')).view()
    READ(channel.fromPath('batch/*.txt')).view()
}
`;
    const files = withCap(2);
    files["nextflow.config"] += "profiles { serial { executor { queueSize = 1 } } }";
    const result = run(source, { ...options, files, launch: { profile: ["cluster", "serial"] } });
    expect(result.error).toBeNull();
    expect(result.simulatedQueueSize).toBe(1);
    expect(result.taskSchedules).toHaveLength(2);
    const starts = result.taskSchedules!.flatMap(s => s.events.filter(e => e.phase === "start").map(e => e.time));
    expect(starts.sort((a, b) => a! - b!)).toEqual([0, 1000, 2000, 3000, 4000, 5000]);
    expect(result.viewLines).toHaveLength(6);
  });

  it("distinguishes the default grid limit from explicit zero and preserves resource limits", () => {
    const batch = Object.fromEntries(Array.from({ length: 102 }, (_, i) => [`batch/${i}.txt`, ""]));
    for (const [size, cpus, peak] of [[undefined, 204, 100], [0, 204, 102], [0, 4, 2], [3, 204, 3]] as const) {
      const config = size === undefined ? configuration : withCap(size)["nextflow.config"];
      const result = run(pipeline, {
        ...options,
        files: { ...batch, "nextflow.config": config },
        infrastructure: { model: "slurm", cpus, memory: "256 GB" },
      });
      expect(result.error).toBeNull();
      expect(result.simulatedQueueSize).toBe(size);
      expect(Math.max(...result.taskSchedules![0]!.events.map(e => e.active))).toBe(peak);
      expect(result.viewLines).toHaveLength(102);
    }
  });

  it("reserves CPUs and memory from the same pool and honours maxForks", () => {
    const result = run(pipeline, options);
    expect(result.error).toBeNull();
    expect(result.simulatedExecutor).toBe("slurm");
    expect(result.taskSchedules![0]!.events.map((e) => [e.phase, e.time, e.active])).toEqual([
      ["start", 0, 1],
      ["start", 0, 2],
      ["finish", 1000, 1],
      ["start", 1000, 2],
      ["finish", 1000, 1],
      ["finish", 2000, 0],
    ]);
    const limited = run(pipeline, { ...options, infrastructure: { model: "slurm", cpus: 8, memory: "3 GB" } });
    const serial = run(pipeline.replace("process READ {", "process READ {\n    maxForks 1"), options);
    for (const res of [limited, serial]) {
      expect(res.error).toBeNull();
      expect(res.taskSchedules![0]!.events.filter((e) => e.phase === "start").map((e) => e.time)).toEqual([
        0, 1000, 2000,
      ]);
    }
  });

  it("distinguishes impossible simulated requests from native diagnostics", () => {
    for (const [cpus, memory] of [
      [1, "8 GB"],
      [8, "1 GB"],
    ] as const) {
      const result = run(pipeline, { ...options, infrastructure: { model: "slurm", cpus, memory } });
      expect(result.error).toMatchObject({
        kind: "simulation",
        message: expect.stringContaining("simulated SLURM queue capacity"),
      });
      expect(result.taskDiagnostics).toEqual([]);
    }
  });

  it("completes two thousand queued tasks without truncating the trace", () => {
    const batch = Object.fromEntries(Array.from({ length: 2000 }, (_, i) => [`batch/${i}.txt`, ""]));
    const result = run(pipeline, {
      ...options,
      files: { ...batch, "nextflow.config": configuration },
      infrastructure: { model: "slurm", cpus: 32, memory: "32 GB" },
    });
    expect(result.error).toBeNull();
    expect(result.trace.truncated).toBe(false);
    expect(result.taskSchedules![0]!.events.at(-1)).toMatchObject({ phase: "finish", time: 125000, active: 0 });
    expect(new Set(result.viewLines).size).toBe(2000);
  });
});
