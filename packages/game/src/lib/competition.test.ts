import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { replayTreatment, treatmentScore, variation, challengeHost } from "./competition.js";
import { runLevel } from "./run-level.js";

const source = new URL("../../../../levels/act-04-the-stations/08-choose-treatment.yaml", import.meta.url);
const parsed = parseLevel(readFileSync(source, "utf8"));
if (!parsed.ok) throw Error("Invalid treatment level");
const level = parsed.level;
const code = levelFiles(level, "solution").get("main.nf")!;
const seeds = [17, 52, 97];

it("replays the public map before scoring each independent survey with the in-game rules", () => {
  const scores = seeds.map(seed => {
    const sample = variation(level, seed);
    expect(sample.map.tiles.map(t => t.tile)).not.toContain("A01");
    const files = Object.fromEntries(levelFiles(sample, "starter"));
    delete files["main.nf"];
    const { result, checks } = runLevel({ files, code, seed, infrastructure: challengeHost, checks: level.checks });
    const check = checks.find(c => c.kind === "treatment-budget");
    if (!check || check.kind !== "treatment-budget") throw Error("Missing check");
    return treatmentScore(result, check)!;
  });
  const entry = replayTreatment(level, code, seeds)!;
  expect(entry).toMatchObject({ cost: 5, wallTime: 1 });
  for (const axis of Object.keys(entry) as Array<keyof typeof entry>) {
    expect(entry[axis]).toBeCloseTo(scores.reduce((sum, score) => sum + score[axis], 0) / seeds.length);
  }
  expect(variation(level, 17)).toEqual(variation(level, 17));
  expect(variation(level, 17)).not.toEqual(variation(level, 52));
});

it("rejects public filenames, invented totals, absent or repeated variants, and the over-budget starter", () => {
  const fixed = code.replace("channel.fromPath('map/tiles/*.json')",
    "channel.of('A01', 'A02', 'A03').map { id -> file(\"map/tiles/${id}.json\") }");
  expect(fixed).not.toEqual(code);
  const files = Object.fromEntries(levelFiles(level, "starter"));
  expect(runLevel({ files, code: fixed, seed: 0, checks: level.checks }).checks.every(c => c.ok)).toBe(true);
  for (const attempt of [fixed, "workflow { println(5) }", files["main.nf"]!]) {
    expect(replayTreatment(level, attempt, seeds)).toBeNull();
  }
  for (const invalid of [[], [17, 17], [-1], [1.5], [2 ** 32]]) expect(replayTreatment(level, code, invalid)).toBeNull();
});
