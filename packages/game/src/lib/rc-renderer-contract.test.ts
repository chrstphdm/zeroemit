import { createRequire } from "node:module";
import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { levelFiles } from "@zeroemit/levels";
import { run } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { expect, it } from "vitest";
import { projectPlot, plotCatalog, PLOT_OPTIONS, tileAt } from "./biome-adapter.js";
import { consoleTimeline } from "./console-replay.js";

const rendererRoot = process.env["ZEROEMIT_RC_RENDERERS"];
it.runIf(Boolean(rendererRoot))("matches public renderer projections to the same host inputs and cursor", async () => {
  const require = createRequire(import.meta.url);
  const biome = require(join(rendererRoot!, "biomerenderer/dist/index.js"));
  const flow = require(join(rendererRoot!, "flowrenderer/dist/index.js"));
  expect(biome.API_VERSION).toBe("6.7.0-alpha.0");
  expect(flow.API_VERSION).toBe("0.6.4-alpha.0");
  const pack = await loadPack(join(import.meta.dirname, "../../../../levels"));
  expect(pack.issues).toEqual([]);
  const catalogue = biome.defineCatalog(plotCatalog("fr"));
  let levels = 0, prefixes = 0;
  for (const { file, level } of pack.levels) {
    if (level.mode !== "browser" || !file.startsWith("act-")) continue;
    const plot = projectPlot(level.map);
    const inspected = biome.inspectScene(plot.scene, PLOT_OPTIONS, catalogue);
    expect(inspected.activeCells, level.id).toBe(plot.scene.cells.length);
    for (const cell of inspected.cells) {
      const tile = tileAt(plot, cell.x, cell.y)!;
      expect(cell.layers, level.id).toEqual(tile.pollutants);
      expect(cell.label, level.id).toBe(tile.tile);
    }
    const files = Object.fromEntries(levelFiles(level, "solution"));
    const code = files["main.nf"];
    expect(code, level.id).toBeDefined();
    for (const seed of [0, 1, 2]) {
      const result = run(code!, {
        files, seed, taskExecutor: executeStationTask,
        ...(level.launch === undefined ? {} : { launch: level.launch }),
        ...(level.infrastructure === undefined ? {} : { infrastructure: level.infrastructure }),
      });
      expect(result.status, level.id).toBe("success");
      const { trace, stdout, viewLines } = result;
      const session = flow.createReplay({ trace, stdout, viewLines });
      const timeline = consoleTimeline(trace, stdout, viewLines);
      expect(session.getInfo().eventCount).toBe(trace.events.length);
      // The host index is inclusive; the renderer cursor is the prefix length.
      const indices = [-1, ...trace.events.map((_, index) => index), -1];
      for (const index of indices) {
        const snapshot = session.seek(index + 1);
        const host = timeline(index);
        expect(session.getCursor(), level.id).toBe(index + 1);
        expect(snapshot.console.recordedLines, level.id).toBe(host.count);
        expect(snapshot.console.pending, level.id).toBe(host.pending);
        expect(snapshot.console.partial, level.id).toBe(host.partial);
        prefixes++;
      }
    }
    levels++;
  }
  expect(levels).toBe(37);
  expect(prefixes).toBeGreaterThan(levels);
  console.log(`RC public contracts: ${levels} browser levels; ${prefixes} cursor comparisons.`);
});
