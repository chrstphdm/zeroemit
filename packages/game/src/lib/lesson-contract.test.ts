import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { lessonFiles } from "./lesson-files.js";
import { levelSource } from "./level-source.js";
import { runLevel } from "./run-level.js";
import { runHint } from "./run-guidance.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));
const level = levels.find(item => item.level.id === "first-treatment")!.level;
const { files, starter, solution } = levelSource(level);
const play = (code: string, seed = 0) => runLevel({ files, code, seed, checks: level.checks });

it("4.1 lets the player isolate the output contract before connecting the sieve", () => {
  expect(starter).toContain("path 'TODO.json'");
  const declared = starter.replace("TODO.json", "treated.json");
  const raw = play(declared);
  expect(raw.result.viewLines).toEqual(["100", "100"]);
  expect(raw.checks.every(c => c.ok)).toBe(false);
  const partial = starter.replace("readings.view", "SIEVE(readings).view");
  const called = play(partial);
  expect(called.result.error?.message).toContain("Missing output");
  expect(runHint(called.result.error!, partial)).toBe("taskOutputFile");
  expect(called.checks.every(c => c.ok)).toBe(false);
  expect(declared.replace("readings.view", "SIEVE(readings).view")).toBe(solution);
});

it.each(["first-treatment", "willow-sample"])("%s accepts direct and named output channels", id => {
  const mission = levels.find(item => item.level.id === id)!.level;
  const source = levelSource(mission);
  const named = source.solution.replace("SIEVE(readings).view", "treated = SIEVE(readings)\n    treated.view");
  expect(named).not.toBe(source.solution);
  for (const code of [source.solution, named]) {
    for (const seed of [0, 7, 19]) {
      const { result, checks } = runLevel({ code, files: source.files, seed, checks: mission.checks });
      expect(result.error).toBeNull();
      expect(checks.every(c => c.ok)).toBe(true);
    }
  }
});

it("4.1 exposes both treated files with distinct task directories and the right tile", () => {
  const { result } = play(solution);
  const outputs = lessonFiles(level.id, files, result).filter(f => f.name.endsWith("treated.json"));
  expect(outputs.map(f => f.name)).toEqual(["A01 · treated.json", "A02 · treated.json"]);
  const paths = outputs.flatMap(f => f.parts.map(p => p.path));
  expect(new Set(paths).size).toBe(2);
  for (const [index, file] of outputs.entries()) {
    const part = file.parts[0]!;
    expect(part.path).toMatch(/\/treated\.json$/);
    expect(JSON.parse(part.content)).toMatchObject({ tile: file.name.slice(0, 3), pollutants: { plastics: [10, 28][index] } });
  }
});
