import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { lessonTopic } from "./lesson-docs.js";
import { levelSource } from "./level-source.js";
import { runLevel } from "./run-level.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function lesson(id: string) {
  const { level } = levels.find(item => item.level.id === id)!;
  const { files, starter, solution } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
  return { level, starter, solution, play };
}

for (const lang of ["fr", "en"] as const) {
  it(`1.5 accepts the ${lang} briefing code on both surveys`, () => {
    const { level, solution, play } = lesson("sort-the-plot");
    const story = level.story[lang];
    const snippets = [...story.matchAll(/`([^`]+)`/g)].map(match => match[1]!);
    const grouping = snippets.find(s => s.includes(".groupBy"));
    const display = snippets.find(s => s.includes(".each"));
    expect(grouping).toBeDefined();
    expect(display).toBeDefined();
    expect(story).not.toContain("pollutants.values()");
    const code = solution.slice(0, solution.indexOf("    sites.groupBy")) + `    ${grouping}\n    ${display}\n}`;
    const { result, checks } = play(code);
    expect(result.stdout).toEqual(["C01, D02, D03", "Zone C: 1", "Zone D: 2"]);
    expect(checks.every(c => c.ok)).toBe(true);
  });

  it(`2.4 adapts the ${lang} pattern before formatting, skipping the incomplete pair`, () => {
    const { level, starter, play } = lesson("before-and-after");
    const example = level.story[lang].match(/`(\*_[^`]+\.json)`/)?.[1];
    expect(example).toBe("*_{am,pm}.json");
    const pattern = example!.replace("am,pm", "before,after");
    const raw = starter.replace("fromPath", "fromFilePairs").replace("*.json", pattern);
    expect(play(raw).result.viewLines.toSorted()).toEqual(["A01", "A02", "B01"].map(id =>
      `[${id}, [map/pairs/${id}_after.json, map/pairs/${id}_before.json]]`));
    const first = level.story[lang].match(/`(readings\[0\])`/)?.[1];
    expect(first).toBeDefined();
    const indexed = raw.replace(".view()", `.map { _tile, readings -> ${first}.name }.view()`);
    expect(play(indexed).result.viewLines.toSorted()).toEqual(["A01_after.json", "A02_after.json", "B01_after.json"]);
  });

  it(`4.8 traces the active input first in the ${lang} hint`, () => {
    const { level, starter } = lesson("choose-treatment");
    expect(starter).toContain("INCINERATE(readings)");
    expect(level.hints[0]![lang]).toMatch(/INCINERATE.*plastics.*oil.*solvents.*(?:aucune station|no station)/);
  });

  it(`links to named Nextflow sections in ${lang}`, () => {
    for (const [id, topic] of [
      ["sort-the-plot", "#groupby-"], ["the-old-notebook", "#implicit-closure-parameter"],
      ["id-and-zone", "#index-expression"],
      ["braid-enough", "#multiple-inputs"], ["share-the-culture", "#multiple-inputs"],
      ["gather-the-booms", "#multiple-inputs"], ["zero-emit-valley", "#multiple-inputs"],
    ] as const) {
      const url = lesson(id).level.docs.find(link => link.includes(topic));
      expect(url, id).toBeDefined();
      expect(lessonTopic(url!, lang)).not.toContain("#");
    }
  });
}

it("1.6 distinguishes the invalid increment from the non-blocking implicit parameter", () => {
  const { solution, play } = lesson("the-old-notebook");
  const count = solution.replace("    readings.each", "    def count = 0\n    count++\n    readings.each");
  expect(play(count).result.status).toBe("error");
  const implicit = play(solution.replace("r -> r.oil", "it.oil"));
  expect(implicit.result.diagnostics).toMatchObject([{ severity: "warn" }]);
  expect(implicit.checks.every(c => c.ok)).toBe(true);
  expect(play(solution).result.diagnostics).toEqual([]);
});

it.each([
  ["first-treatment", "SIEVE", 0, 2],
  ["braid-enough", "ABSORB", 2, 3],
  ["share-the-culture", "BIOREMEDIATE", 1, 3],
] as const)("%s predicts the task count without assuming an arrival order", (id, name, before, after) => {
  const { starter, solution, play } = lesson(id);
  const count = (code: string) => play(code).result.taskSchedules?.find(s => s.process === name)
    ?.events.filter(e => e.phase === "start").length ?? 0;
  expect(count(starter)).toBe(before);
  expect(count(solution)).toBe(after);
});

it("5.2 changes the number of slips in the single delivery", () => {
  const { starter, solution, play } = lesson("gather-the-booms");
  const delivery = (code: string) => {
    const { result } = play(code);
    const tasks = result.taskDiagnostics!.filter(task => task.process === "COMPOST");
    expect(tasks).toHaveLength(1);
    const { input, inputPaths = [input], staged } = tasks[0]!;
    const slips = result.producedFiles!.filter(f => f.output === "residue").map(f => f.path);
    expect(slips).toHaveLength(3);
    expect(inputPaths).toHaveLength(staged.length);
    expect(new Set(inputPaths).size).toBe(staged.length);
    for (const path of inputPaths) expect(slips).toContain(path);
    return staged;
  };
  expect(delivery(starter)).toEqual(["soaked.json"]);
  expect(delivery(solution)).toEqual(["soaked1.json", "soaked2.json", "soaked3.json"]);
});
