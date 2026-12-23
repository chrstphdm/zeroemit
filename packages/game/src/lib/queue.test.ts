import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseLevel } from "@zeroemit/levels";
import { levelSource, program } from "./level-source.js";
import { runLevel } from "./run-level.js";
import { bridgeProfiles } from "./reference-scores.js";
import { projectTreatedTiles } from "./treated-tiles.js";

const raw = readFileSync(new URL("../../../../conformance/archive/levels/act-08-regional-centre/01-regional-queue.yaml", import.meta.url), "utf8");
const parsed = parseLevel(raw);
if (!parsed.ok) throw Error("Invalid regional batch");
const level = parsed.level;
const input = levelSource(level);
function play(config: string, seed = 0) {
  return runLevel({ ...program(input, config), infrastructure: level.infrastructure!, launch: level.launch!, checks: level.checks, seed });
}

it("checks the queue in both profiles and displays only the six measured outputs", () => {
  expect(input.editable).toBe("nextflow.config");
  expect(play(input.starter).result.error?.kind).toBe("simulation");
  for (let seed = 0; seed < 20; seed++) {
    const { result, checks } = play(input.solution, seed);
    expect(checks.every(c => c.ok)).toBe(true);
    expect(checks.at(-1)).toEqual({ kind: "profile", tasks: 6, peak: 4, seconds: 2, ok: true });
    const updated = projectTreatedTiles(level.map.tiles, result);
    expect(updated.map(t => t.pollutants.forever)).toEqual([2, 3, 5, 8, 11, 14]);
    expect(updated.every(t => t.pollutants.plastics === 2)).toBe(true);
  }
});

it("refuses a global SLURM executor, a missing profile and a commented answer", () => {
  const global = play("process.executor = 'slurm'\n" + input.solution);
  expect(global.result.status).toBe("success");
  expect(global.checks.at(-1)).toMatchObject({ kind: "profile", ok: false });
  for (const config of ["", input.starter + "\n// process.executor = 'slurm'"]) {
    expect(play(config).checks.every(c => c.ok)).toBe(false);
  }
});

it("does not award the retry challenge for bypassing the first failed attempt", () => {
  const retry = parseLevel(readFileSync(new URL("../../../../conformance/archive/levels/act-08-regional-centre/03-retry-upstream.yaml", import.meta.url), "utf8"));
  if (!retry.ok) throw Error("Invalid retry challenge");
  const lesson = retry.level;
  const source = levelSource(lesson);
  const exercise = (code: string) => runLevel({ ...program(source, code), infrastructure: lesson.infrastructure!,
    launch: lesson.launch!, checks: lesson.checks, seed: 1 });
  const result = exercise(source.solution);
  expect(result.checks.every(c => c.ok)).toBe(true);
  expect(result.result.producedFiles).toHaveLength(1);
  expect(result.result.stdout).toEqual(["M01: 31"]);
  const bypass = exercise(source.solution.replace("4.GB * task.attempt", "8.GB"));
  expect(bypass.result.stdout).toEqual(result.result.stdout);
  expect(bypass.checks.find(c => c.kind === "task-retry")).toMatchObject({ ok: false, attempts: 1 });
  expect(exercise(source.starter).result.status).toBe("error");
  expect(parseLevel(lessonText("9 GB")).ok).toBe(false);
  expect(parseLevel(lessonText("4 GB")).ok).toBe(false);
  function lessonText(minimum: string) {
    return JSON.stringify({ ...lesson, infrastructure: { ...lesson.infrastructure, minimumTaskMemory: minimum } });
  }
});

it("does not allow a resource request to leak into the default execution", () => {
  const request = parseLevel(readFileSync(new URL("../../../../conformance/archive/levels/act-08-regional-centre/02-station-resources.yaml", import.meta.url), "utf8"));
  if (!request.ok) throw Error("Invalid task requests");
  const lesson = request.level;
  const source = levelSource(lesson);
  for (const setting of ["cpus", "memory", "time", "queue"]) {
    const line = source.solution.split("\n").find(s => s.includes("process." + setting + " ="))!;
    const moved = line.trim() + "\n" + source.solution.replace(line, "");
    const { checks } = runLevel({ ...program(source, moved), infrastructure: lesson.infrastructure!,
      launch: lesson.launch!, checks: lesson.checks, seed: 0 });
    expect(checks.find(c => c.kind === "task-request")?.ok).toBe(true);
    expect(checks.at(-1)).toMatchObject({ kind: "profile", ok: false });
  }
});

it("meets the deadline without borrowing slots or leaking queueSize out of the cluster profile", () => {
  const parsed = parseLevel(readFileSync(new URL("../../../../conformance/archive/levels/act-08-regional-centre/04-three-slots.yaml", import.meta.url), "utf8"));
  if (!parsed.ok) throw Error("Invalid queue window");
  const lesson = parsed.level;
  const source = levelSource(lesson);
  const exercise = (config: string, seed = 0) => runLevel({ ...program(source, config), infrastructure: lesson.infrastructure!,
    launch: lesson.launch!, checks: lesson.checks, seed });
  expect(source.editable).toBe("nextflow.config");
  for (const [size, peak, seconds] of [[0, 6, 1], [1, 1, 6], [2, 2, 3], [3, 3, 2], [4, 4, 2]] as const) {
    for (let seed = 0; seed < 20; seed++) {
      const { result, checks } = exercise(source.starter.replace("queueSize = 1", "queueSize = " + size), seed);
      expect(result.producedFiles).toHaveLength(6);
      expect(checks.at(-1)).toEqual({ kind: "profile", tasks: 6, peak, seconds, ok: true });
      expect(checks.every(c => c.ok)).toBe(size === 3);
    }
  }
  for (const substitute of ["", "// executor.queueSize = 3", "process.cpus = 2", "executor.queueSize = 6\n        process.cpus = 2"]) {
    const { checks } = exercise(source.solution.replace("executor.queueSize = 3", substitute));
    expect(checks.find(c => c.kind === "queue-window")?.ok).toBe(false);
  }
  expect(exercise("executor.queueSize = 3\n" + source.solution).checks.every(c => c.ok)).toBe(false);
});

it("replays each bridge profile on the same six samples and rejects a fast run over budget", () => {
  const parsed = parseLevel(readFileSync(new URL("../../../../conformance/archive/levels/act-08-regional-centre/05-bridge-survey.yaml", import.meta.url), "utf8"));
  if (!parsed.ok) throw Error("Invalid bridge survey");
  const lesson = parsed.level;
  const source = levelSource(lesson);
  const exercise = (config: string, name = "cluster", seed = 0) => runLevel({
    ...program(source, config), infrastructure: lesson.infrastructure!, launch: { profile: [name] }, checks: lesson.checks, seed,
  });
  const expected = exercise(source.solution);
  expect(expected.checks.every(c => c.ok)).toBe(true);
  for (const { name, ...metrics } of bridgeProfiles) {
    const dir = new URL("../../../../conformance/config/bridge-" + name + "/", import.meta.url);
    const config = readFileSync(new URL("nextflow.config", dir), "utf8");
    expect(readFileSync(new URL("profile", dir), "utf8").trim()).toBe(name);
    for (let seed = 0; seed < 20; seed++) {
      const { result, checks } = exercise(config, name, seed);
      expect([...result.stdout].sort()).toEqual([...expected.result.stdout].sort());
      expect(checks.at(-1)).toMatchObject({ kind: "profile", tasks: 6, ok: true, ...metrics });
      expect(checks.every(c => c.ok)).toBe(name === "relay");
    }
  }
  // Memory caps the observed peak at three even without a valid queue limit.
  for (const limit of [null, 0, 3, 4]) {
    const config = source.solution.replace("2 GB", "4 GB").replace("executor.queueSize = 3",
      limit === null ? "" : "executor.queueSize = " + limit);
    const { checks } = exercise(config);
    expect(checks.at(-1)).toMatchObject({ peak: 3, seconds: 2, coreSeconds: 6 });
    expect(checks.find(c => c.kind === "queue-window")).toEqual({
      kind: "queue-window", ok: limit === 3, configured: limit,
    });
  }
  expect(exercise(source.starter).checks.at(-1)).toMatchObject({ seconds: 2, coreSeconds: 12 });
  expect(exercise(source.starter).checks.every(c => c.ok)).toBe(false);
  expect(exercise(source.solution.replace("2 GB", "1 GB")).checks.every(c => c.ok)).toBe(false);
  expect(exercise("process.cpus = 1\n" + source.solution).checks.every(c => c.ok)).toBe(false);
});
