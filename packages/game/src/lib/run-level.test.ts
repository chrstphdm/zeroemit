import { readFileSync } from "node:fs";
import { levelFiles, parseLevel, type Check } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { runLevel } from "./run-level.js";

const settings = {
  files: {},
  seed: 3,
  launch: { params: { threshold: 40, budget: 2 } },
  checks: [
    { view: { lines: ["40", "2"] } },
    { launch_view: { lines: ["60", "1"] } },
    { launch_view: { launch: { params: { budget: 2 } }, lines: ["2", "60"], unordered: true } },
    { launch_view: { launch: { params: { threshold: 40, budget: 3 } }, lines: ["40", "3"] } },
  ] satisfies Check[],
};

const source = `params {
    threshold: Integer = 60
    budget: Integer = 1
}
workflow {
    channel.of(params.threshold, params.budget).view()
}
`;

describe("launch_view", () => {
  it("preserves the main result and replaces rather than merges the launch options", () => {
    const { result, checks } = runLevel({ ...settings, code: source });
    expect(checks.every((c) => c.ok)).toBe(true);
    expect(result).toEqual(runLevel({ ...settings, code: source, checks: [] }).result);
    expect(result.stdout).toEqual(["40", "2"]);
  });
  it("rejects hard-coded values even when the primary output is correct", () => {
    const code = source.replace("params.threshold, params.budget", "40, 2");
    expect(runLevel({ ...settings, code }).checks.map((c) => c.ok)).toEqual([true, false, false, false]);
  });
  it("checks view separately from stdout and requires a successful launch", () => {
    const checks: Check[] = [
      { launch_view: { lines: ["60", "1", "extra"] } },
      { launch_view: { lines: ["60", "1"] } },
      { launch_view: { launch: { params: { unknown: 2 } }, lines: ["60", "1"] } },
    ];
    const code = source.replace("workflow {", 'workflow {\n    println("extra")');
    expect(runLevel({ ...settings, code, checks }).checks.map((c) => c.ok)).toEqual([false, true, false]);
  });
});

it("checks a late arrival without adding it to the player’s visible run", () => {
  const url = new URL("../../../../levels/act-02-tiles-in-motion/01-one-then-fifty.yaml", import.meta.url);
  const parsed = parseLevel(readFileSync(url, "utf8"));
  if (!parsed.ok) throw Error("Invalid level");
  const { level } = parsed;
  const inputs = levelFiles(level, "solution");
  const code = inputs.get("main.nf")!;
  inputs.delete("main.nf");
  const files = Object.fromEntries(inputs);
  const request = { files, seed: 1, checks: level.checks };
  const actual = runLevel({ ...request, code });
  expect(actual.checks.every(c => c.ok)).toBe(true);
  expect(actual.result.viewLines).toHaveLength(8);
  expect(actual.result.viewLines).not.toContain("map/tiles/C07.json");
  expect(Object.hasOwn(files, "map/tiles/C07.json")).toBe(false);
  const hardcoded = code.replace("'map/tiles/*.json'", JSON.stringify(Object.keys(files)));
  const attempt = runLevel({ ...request, code: hardcoded });
  expect(attempt.checks.map(c => c.ok)).toEqual([true, true, false, true]);
});
