import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { run } from "@zeroemit/sim";
import { expect, it } from "vitest";
import { levelSource } from "./level-source.js";
import { runLevel } from "./run-level.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function lesson(order: number) {
  const { level } = levels.find(({ level }) => level.act === 1 && level.order === order)!;
  const { files, starter, solution } = levelSource(level);
  const play = (code: string) => runLevel({ code, files, checks: level.checks, seed: 1 });
  return { level, starter, solution, play };
}

function snippet(text: string, match: string) {
  const code = [...text.matchAll(/`([^`]+)`/g)].find(m => m[1]!.includes(match));
  if (!code) throw Error(`Missing example with ${match}`);
  return code[1]!;
}

for (const lang of ["fr", "en"] as const) {
  it(`1.3 distinguishes missing oil from zero in the ${lang} fallback example`, () => {
    const { level } = lesson(3);
    const fallback = snippet(level.story[lang], "?: 42");
    const presence = snippet(level.debrief![lang], "containsKey");
    const result = run(`workflow {
      def readings = [[pollutants: [plastics: 15]], [pollutants: [oil: 0]], [pollutants: [oil: 18]]]
      readings.each { r ->
        println([${presence}, ${fallback}, r.pollutants.oil ?: 0])
      }
    }`);
    expect(result.stdout).toEqual(["[false, 42, 0]", "[true, 42, 0]", "[true, 18, 18]"]);
  });

  it(`1.5 accepts the 1.4 function in the ${lang} filter on both surveys`, () => {
    const { level, solution, play } = lesson(5);
    const call = snippet(level.story[lang], "total(site)");
    const definition = lesson(4).solution.split("workflow")[0]!;
    const code = definition + solution.replace("r -> r.pollutants.values().sum()", `site -> ${call}`);
    expect(code).toContain(`site -> ${call}`);
    expect(play(code).checks.every(check => check.ok)).toBe(true);
  });
}

it("1.4 printing each sum leaves collect with the returned zeros", () => {
  const { solution, play } = lesson(4);
  const code = solution.replace("return reading.pollutants.values().sum()",
    "println(reading.pollutants.values().sum())\n    return 0");
  const { result, checks } = play(code);
  expect(result.stdout.slice(0, 2)).toEqual(["21", "C01: 0"]);
  expect(result.stdout.at(-1)).toBe("0");
  expect(checks.some(check => !check.ok)).toBe(true);
});
