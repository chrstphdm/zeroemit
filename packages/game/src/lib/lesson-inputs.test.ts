import { globSync, readFileSync } from "node:fs";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { lintScript, run } from "@zeroemit/sim";
import { expect, it } from "vitest";
import { checkInputs } from "./lesson-inputs.js";

function lesson(act: number, order: number) {
  const root = new URL("../../../../levels/", import.meta.url);
  const [file] = globSync(`act-0${act}*/0${order}-*.yaml`, { cwd: root });
  const result = parseLevel(readFileSync(new URL(file!, root), "utf8"));
  if (!result.ok) throw Error(file);
  return { id: result.level.id, code: levelFiles(result.level, "solution").get("main.nf")! };
}

function check(id: string, code: string) {
  return checkInputs(id, code, lintScript(code).script, run);
}

it.each([
  [1, 2, "reading.pollutants.containsKey('solvents')", "reading.pollutants.size() == 3"],
  [1, 3, "oil > threshold", "oil > threshold && oil < 50"],
  [1, 5, "rs.size()", "zone == 'C' ? rs.size() : 3 - sites.findAll { r -> r.zone == 'C' }.size()"],
  [1, 6, "r.oil > 0", "r.oil > 5"],
  [1, 1, "${oil}", "42"],
  [1, 2, "${reading.pollutants.containsKey('solvents')}", "false"],
  [1, 3, "oil > threshold", "r.tile in ['A01', 'B03']"],
  [1, 4, "reading.pollutants.values().sum()", "[C01: 21, C02: 0, C03: 9, D01: 20, D02: 26, D03: 24][reading.tile]"],
  [1, 5, "r.pollutants.values().sum() > threshold", "r.tile in ['C01', 'D02', 'D03']"],
  [1, 6, "r.oil == 0", "r.tile == 'A02'"],
  [2, 2, "channel.fromList(mission)", "channel.fromList([mission[0], mission[1], mission[2]])"],
] as const)("replays %i.%i and detects a fixed answer despite matching console output", (act, order, fragment, fixed) => {
  const { id, code } = lesson(act, order);
  const reference = run(code);
  const shortcut = code.replace(fragment, fixed);
  expect(shortcut).not.toBe(code);
  expect(run(shortcut)).toMatchObject({ status: "success", stdout: reference.stdout });
  expect(check(id, code)).toBe(true);
  expect(check(id, shortcut)).toBe(false);
});

it("changes only input literals, preserving comments, Unicode, quoted keys, renamed variables and CRLF", () => {
  const { id, code } = lesson(1, 2);
  const source = code.replaceAll("reading", "entry")
    .replace("def entry", "/* 🚚 A01 42 */ def entry")
    .replace("tile: 'A01'", '"tile": "A01"').replaceAll("\n", "\r\n");
  const script = lintScript(source).script;
  const before = structuredClone(script);
  expect(checkInputs(id, source, script, replay => {
    expect(replay).toContain("/* 🚚 A01 42 */ def entry");
    expect(replay).toMatch(/(solvents|plastics): 0/);
    expect(replay).toContain("\r\n");
    return run(replay);
  })).toBe(true);
  expect(script).toEqual(before);
});

it("accepts other correct algorithms and inline list inputs", () => {
  const { id, code } = lesson(1, 3);
  const alternative = code.replace("oil > threshold", "threshold < oil");
  expect(check(id, alternative)).toBe(true);
  expect(check("the-mission-list", `workflow {
    channel.fromList(['A01', 'A03', 'B02']).view { t -> "Mission: \${t}" }
  }`)).toBe(true);
});

it("fails closed on missing inputs, stale positions and unsuccessful replays", () => {
  const { id, code } = lesson(1, 1);
  const script = lintScript(code).script;
  expect(checkInputs(id, code, null, run)).toBe(false);
  expect(checkInputs(id, code.replace("42", "41"), script, run)).toBe(false);
  expect(check(id, 'workflow { println("Tile A01, zone A: 42 units of oil") }')).toBe(false);
  expect(checkInputs(id, code, script, text => ({ ...run(text), status: "error" }))).toBe(false);
});
