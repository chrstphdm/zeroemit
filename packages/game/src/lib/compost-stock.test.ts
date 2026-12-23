import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { levelFiles, parseLevel } from "@zeroemit/levels";
import { run, type ProducedFile } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { projectCompostStock } from "./compost-stock.js";
import { projectTreatedTiles } from "./treated-tiles.js";

function lesson(name: string) {
  const file = new URL(`../../../../levels/act-05-the-treatment-chain/${name}.yaml`, import.meta.url);
  const parsed = parseLevel(readFileSync(file, "utf8"));
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
  const { level } = parsed;
  return {
    tiles: level.map.tiles,
    play(kind: "starter" | "solution", seed: number) {
      const files = Object.fromEntries(levelFiles(level, kind));
      const result = run(files["main.nf"]!, {
        files, seed, taskExecutor: executeStationTask, ...(level.launch && { launch: level.launch }),
      });
      expect(result.error).toBeNull();
      return result;
    },
  };
}

describe("Act 5 stocks and treated tiles", () => {
  const { tiles, play } = lesson("02-gather-the-booms");

  it("shows a single partial batch for the starter and the full batch for the solution", () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const kind of ["starter", "solution"] as const) {
        const run = play(kind, seed);
        const batch = run.producedFiles!.find(file => file.path.endsWith("/compost.json"))!;
        const amount = projectCompostStock(tiles, { ...run, stdout: ["compost: 999"], viewLines: [] });
        expect(amount).toBe(JSON.parse(batch.content).compost);
        if (kind === "starter") expect([30, 24, 15]).toContain(amount);
        else expect(amount).toBe(69);
        expect(projectTreatedTiles(tiles, run).map(t => t.pollutants.oil)).toEqual([40, 32, 20]);
      }
    }
  });

  it("does not display a total for failures, ambiguous batches or inconsistent input provenance", () => {
    const run = play("solution", 0);
    const files = run.producedFiles!;
    const batch = files.find(file => file.path.endsWith("/compost.json"))!;
    const paths = batch.inputPaths!;
    const residue = files.find(file => file.path === paths[0])!;
    const stock = (producedFiles: ProducedFile[]) => projectCompostStock(tiles, { ...run, producedFiles });
    const change = (target: ProducedFile, patch: Partial<ProducedFile>) =>
      stock(files.map(file => file === target ? { ...file, ...patch } : file));
    expect(stock([...files].reverse())).toBe(69);
    expect(projectCompostStock(tiles, { ...run, status: "error" })).toBeNull();
    expect(stock(files.filter(f => f !== batch))).toBeNull();
    expect(stock([...files, { ...batch, path: "/launch/work/sim/99/compost.json" }])).toBeNull();
    expect(stock([...files, residue])).toBeNull();
    expect(change(batch, { content: "invalid" })).toBeNull();
    expect(change(batch, { content: JSON.stringify({ ...JSON.parse(batch.content), compost: -1 }) })).toBeNull();
    expect(change(batch, { content: JSON.stringify({ ...JSON.parse(batch.content), soaked_booms: 120 }) })).toBeNull();
    expect(change(batch, { content: JSON.stringify({ ...JSON.parse(batch.content), tiles: ["A01", "A02", "B01"] }) })).toBeNull();
    expect(change(batch, { inputPaths: [paths[0]!, paths[0]!, paths[2]!] })).toBeNull();
    expect(change(batch, { inputPaths: paths.slice(1) })).toBeNull();
    expect(change(batch, { inputPaths: ["/missing", ...paths.slice(1)] })).toBeNull();
    expect(change(residue, { input: "/launch/map/tiles/Z99.json" })).toBeNull();
    expect(change(residue, { output: "treated" })).toBeNull();
    expect(change(residue, { metadata: { id: "Z99" } })).toBeNull();
  });

  it("projects only the sieve passes actually run in 5.3", () => {
    const route = lesson("03-sieve-on-demand");
    for (const kind of ["starter", "solution"] as const) {
      const run = route.play(kind, 0);
      expect(projectCompostStock(route.tiles, run)).toBeNull();
      expect(projectTreatedTiles(route.tiles, run).map(t => t.pollutants.plastics))
        .toEqual(kind === "starter" ? [40, 10, 50, 80] : [40, 10, 5, 80]);
    }
  });

  it("uses the supplied module and the six final readings on the map", () => {
    const ferry = lesson("04-share-the-sieve");
    expect(projectTreatedTiles(ferry.tiles, ferry.play("solution", 4)).map(t => t.pollutants.plastics)).toEqual([9, 6]);
    const valley = lesson("05-zero-emit-valley");
    const result = valley.play("solution", 4);
    expect(projectCompostStock(valley.tiles, result)).toBe(69);
    expect(projectTreatedTiles(valley.tiles, result).map(t => t.pollutants)).toEqual([
      { oil: 40 }, { oil: 32 }, { oil: 20 }, { plastics: 26 }, { plastics: 7 }, { plastics: 6 },
    ]);
  });
});
