import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { levelSource } from "./level-source.js";
import { browserResult, runHint } from "./run-guidance.js";
import { runLevel } from "./run-level.js";
import { t, type UiKey } from "./i18n.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function lesson(id: string) {
  const { level } = levels.find(l => l.level.id === id)!;
  const { starter, solution, files } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
  return { starter, solution, play };
}

it.each([
  ["first-treatment", "SIEVE(readings).view", "SIEVE(readings)\n    SIEVE.out.view"],
  ["separate-residue", "outputs.residue.view", "SEPARATE.out.residue.view"],
  ["close-the-chain", "DIGEST(separated.residue)", "DIGEST(SEPARATE.out.residue)"],
  ["mill-dispatch", "MOBILE(orders)", "MOBILE(LAB.out)"],
  ["willow-sample", "SIEVE(readings).view", "SIEVE(readings)\n    SIEVE.out.view"],
])("guides the unsupported output notation in %s without offering local mode", (id, before, after) => {
  const { solution, play } = lesson(id);
  const code = solution.replace(before, after);
  const { result } = play(code);
  const adapted = browserResult(result);
  expect(adapted.error?.kind).toBe("unsupported");
  expect(JSON.stringify(adapted)).not.toContain("local mode");
  expect(adapted.error?.line).toBe(result.error?.line);
  const hint = runHint(adapted.error!, code);
  expect(hint).toBe("processOutput");
  for (const lang of ["fr", "en"] as const) expect(t(lang, hint)).toContain("result.view()");
});

it("keeps script errors and misspelled variables distinct from process outputs", () => {
  const error = { kind: "unsupported", message: "The name `x`", line: 1, column: 1 } as const;
  expect(runHint(error, "x.output")).toBe("unsupported");
  expect(runHint({ ...error, kind: "script" }, "x.out")).toBe("explainScript");
});

it("distinguishes a bare path, an unknown label and a correctly tagged file in 4.2", () => {
  const { starter, solution, play } = lesson("metadata-travels");
  const code = solution.replace("SIEVE(tagged)", "SIEVE(readings)");
  const { result } = play(code);
  const error = browserResult(result).error!;
  expect(error.kind).toBe("script");
  expect(error.message).toContain("Input tuple does not match tuple declaration in process `SIEVE`");
  expect(code.split("\n")[error.line - 1]!.slice(error.column - 1)).toMatch(/^SIEVE\(readings\)/);
  expect(result.trace.events).toContainEqual(expect.objectContaining({ type: "error", message: error.message }));
  expect(result.taskDiagnostics).toHaveLength(0);
  const hint = runHint(error, code);
  expect(hint).toBe("pathInsteadOfTuple");
  for (const lang of ["fr", "en"] as const) expect(t(lang, hint)).toContain("tuple");

  const unknown = play(starter);
  expect(unknown.result.status).toBe("success");
  expect(unknown.checks.every(c => c.ok)).toBe(false);
  expect(play(solution).checks.every(c => c.ok)).toBe(true);
  const extra = play(solution.replace("f.baseName", "42")).result;
  expect(extra.error?.kind).toBe("unsupported");
  expect(runHint(extra.error!, solution)).toBe("unsupported");
});

function expectRefusal(code: string, play: ReturnType<typeof lesson>["play"], hint: UiKey, ...terms: string[]) {
  const { result } = play(code);
  const error = browserResult(result).error!;
  expect(error?.kind).toBe("unsupported");
  expect(error.message).not.toContain("local mode");
  expect(runHint(error, code)).toBe(hint);
  for (const lang of ["fr", "en"] as const) {
    for (const term of terms) expect(t(lang, hint)).toContain(term);
  }
  return error;
}

it("4.3 separates an unsupported expression from a measured concurrency limit", () => {
  const { solution, play } = lesson("two-station-slots");
  const code = solution.replace("maxForks 2", "maxForks 1 + 1");
  const error = expectRefusal(code, play, "maxForksLiteral", "maxForks");
  expect(code.split("\n")[error.line - 1]!.slice(error.column - 1)).toBe("maxForks 1 + 1");
  expect(t("fr", "maxForksLiteral")).toContain("entier");
  expect(t("en", "maxForksLiteral")).toContain("whole number");
  for (const lang of ["fr", "en"] as const) expect(t(lang, "maxForksLiteral")).not.toMatch(/\d|deux|two/);
  for (const limit of [1, 2, 4]) {
    const { result, checks } = play(solution.replace("maxForks 2", "maxForks " + limit));
    expect(result.producedFiles).toHaveLength(4);
    expect(checks.find(c => c.kind === "task-concurrency")).toMatchObject({ peak: limit, ok: limit === 2 });
  }
});

it("4.6 distinguishes a scalar threshold from a culture consumed only once", () => {
  const { starter, solution, play } = lesson("share-the-culture");
  const code = solution.replace("threshold = channel.value(15)", "threshold = 15");
  expectRefusal(code, play, "sharedThreshold", "channel.value", "first()");
  expectRefusal(solution.replace("readings, culture, threshold", "readings, 'culture', threshold"), play, "unsupported");
  const treated = (source: string) => play(source).result.taskDiagnostics?.filter(t => t.process === "BIOREMEDIATE");
  expect(treated(starter)).toHaveLength(1);
  expect(treated(solution)).toHaveLength(3);
});

it("4.7 distinguishes a rejected interpolation from a missing file inside a task", () => {
  const { starter, solution, play } = lesson("inspect-task-work");
  const code = solution.replace("${reading}", "${reading.name}");
  expectRefusal(code, play, "pathInterpolation", "path", ".name");
  expect(play(code).result.taskDiagnostics).toHaveLength(0);
  expectRefusal(solution.replace("${reading}", "${reading.text}"), play, "unsupported");
  const { result } = play(starter);
  expect(runHint(result.error!, starter)).toBe("taskInputFile");
  for (const lang of ["fr", "en"] as const) expect(t(lang, "taskInputFile")).toContain("work");
  expect(result.taskDiagnostics?.find(t => t.state === "error")).toMatchObject({ staged: ["A02.json"] });
  expect(play(solution).result.taskDiagnostics?.map(t => t.state)).toEqual(["success", "success"]);
});

it("5.2 identifies the tuple extraction before the delivery reaches COMPOST", () => {
  const { starter, solution, play } = lesson("gather-the-booms");
  const code = solution.replace(".map { _meta, f -> f }.collect()", ".collect { _meta, f -> f }");
  expectRefusal(code, play, "collectPaths", "collect", "map", "tuple", "absorbed.residue");
  expectRefusal(code.replace("absorbed.residue.collect", "readings.collect"), play, "unsupported");
  expect(play(starter).result.stdout).toContain("compost: 30");
  expect(play(solution).result.stdout).toContain("compost: 69");
});

it("5.4 distinguishes the supplied module's suffix from a missing module", () => {
  const { starter, solution, play } = lesson("share-the-sieve");
  expectRefusal(starter.replace("./modules/sieve", "./modules/sieve.nf"), play, "moduleSuffix", "modules/sieve.nf", "include", "prepare");
  const code = solution.replace("./modules/sieve", "./modules/sieve.nf");
  expectRefusal(code, play, "moduleSuffix", "modules/sieve.nf", "include", "prepare");
  expectRefusal(solution.replace("./modules/sieve", "./modules/missing"), play, "missingModule", "include");
  expectRefusal(code.replace("./modules/sieve.nf", "./modules/missing.nf"), play, "unsupported");
  expect(play(code.replace("sieve.nf", "sieve")).checks.every(c => c.ok)).toBe(true);
});
