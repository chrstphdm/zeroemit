import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { levelSource } from "./level-source.js";
import { browserResult, runHint } from "./run-guidance.js";
import { runLevel } from "./run-level.js";
import { t } from "./i18n.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

it.each([
  ["first-treatment", "SIEVE(readings).view", "SIEVE(readings)\n    SIEVE.out.view"],
  ["separate-residue", "outputs.residue.view", "SEPARATE.out.residue.view"],
  ["close-the-chain", "DIGEST(separated.residue)", "DIGEST(SEPARATE.out.residue)"],
  ["mill-dispatch", "MOBILE(orders)", "MOBILE(LAB.out)"],
  ["willow-sample", "SIEVE(readings).view", "SIEVE(readings)\n    SIEVE.out.view"],
])("guides the unsupported output notation in %s without offering local mode", (id, before, after) => {
  const { level } = levels.find(l => l.level.id === id)!;
  const { solution, files } = levelSource(level);
  const code = solution.replace(before, after);
  const { result } = runLevel({ code, files, checks: level.checks, seed: 1 });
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
  const { level } = levels.find(l => l.level.id === "metadata-travels")!;
  const { starter, solution, files } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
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
