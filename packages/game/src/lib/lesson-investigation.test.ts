import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { expect, it } from "vitest";
import { checkInvestigation } from "./lesson-investigation.js";
import { levelSource } from "./level-source.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));
const investigation = levels.filter(({ level }) => level.act === 8).map(({ level }) => ({
  id: level.id, ...levelSource(level),
}));

function play(code: string, files: Record<string, string>) {
  return run(code, { files, seed: 3, taskExecutor: executeStationTask });
}

it.each(investigation)("replays $id independently and rejects a copy of the visible answers", ({ id, files, solution }) => {
  const before = { ...files };
  const visible = play(solution, files);
  expect(visible.status).toBe("success");
  expect(checkInvestigation(id, files, other => play(solution, other))).toBe(true);
  expect(checkInvestigation(id, files, () => visible)).toBe(false);
  expect(files).toEqual(before);
});

it.each([
  ["beach-readings", "row.forever", "[K01: 2, K02: 3, K03: 5, K04: 8, K05: 11, K06: 14][row.tile]"],
  ["fork-survey", "row.branch", "row.tile < 'L04' ? 'west' : 'east'"],
  ["willow-sample", "${t.pollutants.plastics}", "9"],
  ["drone-transect", "row.forever.toInteger() > row.previousMax.toInteger()", "row.forever > row.previousMax"],
  ["drone-transect", "row.previousMax.toInteger()", "33"],
  ["bridge-evidence", "${values.size()}", "3"],
  ["bridge-evidence", "row.forever.toInteger()", "row.forever"],
])("%s rejects a shortcut that matches the original data (%s)", (id, expression, shortcut) => {
  const { files, solution } = investigation.find(mission => mission.id === id)!;
  const code = solution.replace(expression, shortcut);
  const primary = play(code, files);
  expect(primary.status).toBe("success");
  expect(primary.viewLines).toEqual(play(solution, files).viewLines);
  expect(checkInvestigation(id, files, other => play(code, other))).toBe(false);
});

it("accepts an equivalent comparison and any arrival order, but not duplicates or a failed run", () => {
  const { id, files, solution } = investigation.find(mission => mission.id === "drone-transect")!;
  const code = solution.replace("row.forever.toInteger() > row.previousMax.toInteger()",
    "row.previousMax.toInteger() < row.forever.toInteger()");
  expect(checkInvestigation(id, files, other => {
    const result = play(code, other);
    return { ...result, viewLines: result.viewLines.reverse() };
  })).toBe(true);
  expect(checkInvestigation(id, files, other => {
    const result = play(code, other);
    return { ...result, viewLines: ["N02: 10", "N02: 10"] };
  })).toBe(false);
  expect(checkInvestigation(id, files, other => ({ ...play(code, other), status: "error" }))).toBe(false);
});
