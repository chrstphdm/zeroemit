import type { Tile } from "@zeroemit/levels";
import type { RunResult } from "@zeroemit/sim";
import { parseReading } from "@zeroemit/stations";

/** Show only a single observed batch, which can be smaller than the full delivery.
 * Follow its actual file inputs. Unconsumed residue files stay out of the stock. */
export function projectCompostStock(initial: readonly Tile[], run: RunResult): number | null {
  if (run.status !== "success" || !run.producedFiles) return null;
  const files = run.producedFiles;
  const batches = files.filter(file => file.path.endsWith("/compost.json"));
  const batch = batches[0];
  if (!batch || batches.length !== 1) return null;

  const sources = batch.inputPaths ?? [batch.input];
  if (!sources.length || sources.length > initial.length) return null;
  const byPath = new Map(files.map(file => [file.path, file]));
  if (byPath.size !== files.length) return null;
  const tiles = new Set<string>();
  let total = 0;
  try {
    for (const path of sources) {
      const file = byPath.get(path);
      if (file?.output !== "residue") return null;
      const reading = parseReading(file.content);
      const tile = initial.find(t => t.tile === reading.tile);
      if (!tile || tiles.has(tile.tile) || reading.zone !== tile.zone || reading.terrain !== tile.terrain ||
          file.input !== `/launch/map/tiles/${tile.tile}.json` || file.metadata?.["id"] !== tile.tile) return null;
      const amount = reading.pollutants.soaked_booms;
      if (amount === undefined || Object.keys(reading.pollutants).length !== 1) return null;
      tiles.add(tile.tile);
      total += amount;
    }
    const stock = JSON.parse(batch.content);
    const ids = [...tiles].sort();
    if (!Array.isArray(stock.tiles) || stock.tiles.length !== ids.length ||
        ids.some((id, i) => stock.tiles[i] !== id) || stock.soaked_booms !== total ||
        !Number.isSafeInteger(stock.compost) || stock.compost < 0 || stock.compost > total) return null;
    return stock.compost;
  } catch {
    return null;
  }
}
