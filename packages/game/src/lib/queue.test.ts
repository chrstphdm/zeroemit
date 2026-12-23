import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseLevel } from "@zeroemit/levels";
import { levelSource, program } from "./level-source.js";
import { runLevel } from "./run-level.js";
import { projectTreatedTiles } from "./treated-tiles.js";

const raw = readFileSync(new URL("../../../../levels/act-08-regional-centre/01-regional-queue.yaml", import.meta.url), "utf8");
const parsed = parseLevel(raw);
if (!parsed.ok) throw Error("Invalid regional batch");
const level = parsed.level;
const input = levelSource(level);
function play(config: string, seed = 0) {
  return runLevel({ ...program(input, config), infrastructure: level.infrastructure!, launch: level.launch!, checks: level.checks, seed });
}

it("checks the queue in both profiles and displays only the six measured outputs", () => {
  expect(input.editable).toBe("nextflow.config");
  expect(play(input.starter).result.error?.kind).toBe("simulation");
  for (let seed = 0; seed < 20; seed++) {
    const { result, checks } = play(input.solution, seed);
    expect(checks.every(c => c.ok)).toBe(true);
    expect(checks.at(-1)).toEqual({ kind: "profile", tasks: 6, peak: 4, seconds: 2, ok: true });
    const updated = projectTreatedTiles(level.map.tiles, result);
    expect(updated.map(t => t.pollutants.forever)).toEqual([2, 3, 5, 8, 11, 14]);
    expect(updated.every(t => t.pollutants.plastics === 2)).toBe(true);
  }
});

it("refuses a global SLURM executor, a missing profile and a commented answer", () => {
  const global = play("process.executor = 'slurm'\n" + input.solution);
  expect(global.result.status).toBe("success");
  expect(global.checks.at(-1)).toMatchObject({ kind: "profile", ok: false });
  for (const config of ["", input.starter + "\n// process.executor = 'slurm'"]) {
    expect(play(config).checks.every(c => c.ok)).toBe(false);
  }
});
