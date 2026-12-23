import type { Check } from "@zeroemit/levels";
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
