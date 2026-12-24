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
