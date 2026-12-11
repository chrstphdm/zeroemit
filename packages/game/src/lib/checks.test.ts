import { parseLevel, levelFiles } from "@zeroemit/levels";
import { lintScript, run } from "@zeroemit/sim";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compareLines, evaluateChecks, tilesNamed } from "./checks.js";

const ACTS = ["act-01-read-the-map", "act-02-tiles-in-motion", "act-03-sort-and-assemble"].map((dir) => join(import.meta.dirname, "../../../../levels", dir));

describe("compareLines", () => {
  it("marks each expected line, in order, and counts extra lines", () => {
    expect(compareLines(["a", "b"], ["a", "c", "d"], false)).toEqual({
      ok: false,
      lines: [
        { want: "a", ok: true, got: "a" },
        { want: "b", ok: false, got: "c" },
      ],
      extra: 1,
    });
  });

  it("ignores the order when asked, each printed line matching once", () => {
    expect(compareLines(["a", "a", "b"], ["b", "a", "a"], true).ok).toBe(true);
    expect(compareLines(["a", "a"], ["a", "b"], true)).toMatchObject({ ok: false, extra: 1 });
  });
});

describe("tilesNamed", () => {
  it("finds the known tile ids of a line, once each", () => {
    const known = new Set(["A01", "B02"]);
    expect(tilesNamed("A01: polluted, B02 and A01, C09, XA01, A012", known)).toEqual(["A01", "B02"]);
  });
});

describe("browser acts in the game", () => {
  for (const [dir, name] of ACTS.flatMap((dir) => readdirSync(dir).map((name) => [dir, name] as const))) {
    it(`${name}: the solution passes every check and the starter does not`, () => {
      const parsed = parseLevel(readFileSync(join(dir, name), "utf8"));
      if (!parsed.ok) throw new Error(`${name}: invalid level`);
      for (const code of ["solution", "starter"] as const) {
        const files = Object.fromEntries(levelFiles(parsed.level, code));
        const script = files["main.nf"]!;
        const results = evaluateChecks(parsed.level.checks, lintScript(script).script, run(script, { files, seed: 0 }));
        expect(results.every((r) => r.ok), code).toBe(code === "solution");
      }
    });
  }
});
