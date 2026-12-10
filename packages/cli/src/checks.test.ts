import { readFile } from "node:fs/promises";
import { parseLevel, type Level } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { evaluateChecks } from "./checks.js";

const parsed = parseLevel(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));
if (!parsed.ok) throw new Error("example level is invalid");
const level: Level = parsed.level;
const lines = ["[A02, clay, map/tiles/A02.json]", "[A01, sand, map/tiles/A01.json]", "[B01, sand, map/tiles/B01.json]"];

describe("evaluateChecks on a real run", () => {
  it("passes the example solution, in any order", () => {
    expect(evaluateChecks(level, level.solution as string, { exit: 0, stdout: lines })).toEqual([]);
  });

  it("reports missing lines and a missing operator", () => {
    const failures = evaluateChecks(level, level.starter as string, { exit: 0, stdout: [] });
    expect(failures.map((f) => f.check)).toEqual(["view", "uses_operator"]);
    expect(failures[1]?.message.en).toBe("the code does not use the operator 'join'");
  });

  it("compares every stdout line, in order unless unordered", () => {
    const withStdout: Level = { ...level, checks: [{ stdout: { lines: ["a", "b"] } }] };
    expect(evaluateChecks(withStdout, "", { exit: 0, stdout: ["a", "b"] })).toEqual([]);
    expect(evaluateChecks(withStdout, "", { exit: 0, stdout: ["b", "a"] }).map((f) => f.check)).toEqual(["stdout"]);
    const unordered: Level = { ...level, checks: [{ stdout: { lines: ["a", "b"], unordered: true } }] };
    expect(evaluateChecks(unordered, "", { exit: 0, stdout: ["b", "a"] })).toEqual([]);
  });

  it("compares the exit status", () => {
    const withExit: Level = { ...level, checks: [{ exit: "success" }] };
    expect(evaluateChecks(withExit, "", { exit: 1, stdout: [] }).map((f) => f.message.fr)).toEqual(["le lancement devait finir en success, il finit en error"]);
  });
});
