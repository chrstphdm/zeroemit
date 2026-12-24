import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { expect, it } from "vitest";
import { checkInvestigation } from "./lesson-investigation.js";
import { levelSource } from "./level-source.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));
const investigation = levels.filter(({ level }) => level.act === 8).map(({ level }) => ({
  id: level.id, level, ...levelSource(level),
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

for (const lang of ["fr", "en"] as const) {
  it(`8.2 and 8.5 let players choose the operator before the second ${lang} hint`, () => {
    for (const id of ["fork-survey", "bridge-evidence"]) {
      const { level } = investigation.find(m => m.id === id)!;
      expect([level.story, level.goal, level.hints[0]!].map(text => text[lang]).join(" ")).not.toMatch(/\bjoin\b/);
      expect(level.docs.slice(0, 3).map(url => url.split("#")[1])).toEqual(["mix", "combine", "join"]);
      expect(level.hints[1]![lang]).toContain("`join`");
    }
  });

  it(`8.4 runs the ${lang} text and number comparison before the filter`, () => {
    const { level, starter, files } = investigation.find(m => m.id === "drone-transect")!;
    const example = level.story[lang].match(/`(println[^`]+)`/)![1]!;
    const probe = starter.replace("workflow {", `workflow {\n    ${example}`);
    expect(play(probe, files).stdout).toEqual(["[true, false]", ...play(starter, files).stdout]);
  });
}

it("8.2 leaves the sample key to build before joining the two sources", () => {
  const { starter, solution, files } = investigation.find(m => m.id === "fork-survey")!;
  const initial = play(starter, files);
  expect(initial.viewLines).toHaveLength(12);
  expect(initial.viewLines.filter(line => line.includes("L05"))).toHaveLength(2);
  const joinOnly = starter.replace(".mix(samples)", ".join(samples)");
  expect(checkInvestigation("fork-survey", files, other => play(joinOnly, other))).toBe(false);
  expect(checkInvestigation("fork-survey", files, other => play(solution, other))).toBe(true);
});

it("8.5 keeps the same 12 separate rows, 36 combinations and six matches when P01 arrives last", () => {
  const { starter, solution, files } = investigation.find(m => m.id === "bridge-evidence")!;
  const path = "map/lab.csv";
  const shuffled = { ...files, [path]: files[path]!.replace("P01,32\n", "") + "P01,32\n" };
  const mixed = starter.replace(".combine(lab)", ".mix(lab)");
  const matched = starter.replace(".combine(lab)", ".join(lab)");
  for (const [code, count] of [[mixed, 12], [starter, 36], [matched, 6], [solution, 2]] as const) {
    const lines = play(code, files).viewLines.toSorted();
    expect(lines).toHaveLength(count);
    expect(play(code, shuffled).viewLines.toSorted()).toEqual(lines);
  }
  expect(play(starter, shuffled).viewLines.filter(line => line.startsWith("[P01,"))).toHaveLength(6);
  expect(play(matched, shuffled).viewLines).toContain("[P01, downstream, 32]");
  expect(checkInvestigation("bridge-evidence", files, other => play(matched, other))).toBe(false);
  expect(play(solution, files).viewLines.sort()).toEqual(["downstream: 3 (31..32)", "upstream: 3 (47..48)"]);
});

it("8.5 compares numbers across digit lengths while retaining repeated readings", () => {
  const { solution, files } = investigation.find(m => m.id === "bridge-evidence")!;
  const lab = { ...files, "map/lab.csv": "bottle,forever\nP05,48\nP06,47\nP03,9\nP02,10\nP04,47\nP01,9\n" };
  expect(play(solution, lab).viewLines).toContain("downstream: 3 (9..10)");
  expect(play(solution.replace(".toInteger()", ""), lab).viewLines).toContain("downstream: 3 (10..9)");
});
