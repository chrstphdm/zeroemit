import type { Tile } from "@zeroemit/levels";
import { parseReading, RESIDUES, type Reading } from "@zeroemit/stations";
import type { RunResult, ProducedFile } from "@zeroemit/sim";

interface Lineage {
  root: string;
  role: "soil" | "residue";
  reading: Reading;
  path: string;
}
export interface ChainProjection {
  tiles: readonly Tile[];
  residueStock: number | null;
  ambiguous: readonly string[];
}
/** Follow actual file inputs, not task order or filename alone.
 * A fork of the same soil or residue is ambiguous, not two physical stocks.
 * Distinct residue siblings of successive soil treatments are additive.
 */
export function projectTreatmentChain(initial: readonly Tile[], run: RunResult): ChainProjection {
  if (run.status !== "success" || !run.producedFiles) return { tiles: initial, residueStock: null, ambiguous: [] };
  const roots = new Map(
    initial.map((t) => [
      "/launch/map/tiles/" + t.tile + ".json",
      { root: t.tile, role: "soil" as const, reading: t, path: "/launch/map/tiles/" + t.tile + ".json" },
    ]),
  );
  const lineage = new Map<string, Lineage>(roots),
    consumed = new Set<string>(),
    ambiguous = new Set<string>();
  const tasks = new Map<string, ProducedFile[]>();
  for (const f of run.producedFiles) {
    const dir = f.path.split("/").slice(0, -1).join("/");
    const siblings = tasks.get(dir) ?? [];
    siblings.push(f);
    tasks.set(dir, siblings);
  }
  const sameKeys = (a: Reading, b: Reading) =>
    JSON.stringify(Object.keys(a.pollutants).sort()) === JSON.stringify(Object.keys(b.pollutants).sort());
  const pending = [...tasks.values()];
  // Resolve topologically even when completions are presented out of order.
  while (pending.length) {
    let progress = false;
    for (let i = pending.length - 1; i >= 0; i--) {
      const siblings = pending[i]!,
        input = siblings[0]!.input,
        parent = lineage.get(input);
      if (!parent) continue;
      pending.splice(i, 1);
      progress = true;
      if (consumed.has(input)) {
        ambiguous.add(parent.root);
        continue;
      }
      const next: Lineage[] = [];
      try {
        if (siblings.some((f) => f.input !== input || f.process !== siblings[0]!.process)) throw Error("Inconsistent task");
        const seen = new Set<string>();
        let treated = 0,
          residue = 0;
        for (const f of siblings) {
          if (seen.has(f.path) || lineage.has(f.path)) throw Error("Duplicate path");
          seen.add(f.path);
          const reading = parseReading(f.content);
          if (
            reading.tile !== parent.reading.tile ||
            reading.zone !== parent.reading.zone ||
            reading.terrain !== parent.reading.terrain
          )
            throw Error("Identity changed");
          const role = f.output === "residue" ? "residue" : parent.role;
          if (f.output === "residue") {
            const keys = Object.keys(reading.pollutants);
            if (++residue > 1 || keys.length === 0 || keys.some((k) => !RESIDUES.some((r) => r === k)))
              throw Error("Invalid residue");
          } else {
            if (
              (f.output !== undefined && f.output !== "treated") ||
              ++treated > 1 ||
              !sameKeys(reading, parent.reading) ||
              Object.entries(reading.pollutants).some(
                ([k, v]) => v > (parent.reading.pollutants[k as keyof Reading["pollutants"]] ?? 0),
              )
            )
              throw Error("Invalid treatment");
          }
          next.push({ root: parent.root, role, reading, path: f.path });
        }
        if (treated !== 1) throw Error("Missing treated sibling");
        consumed.add(input);
        for (const n of next) lineage.set(n.path, n);
      } catch {
        ambiguous.add(parent.root);
      }
    }
    if (!progress) break; // unrelated preparations or unreachable files cannot change the map
  }
  const terminal = [...lineage.values()].filter((n) => !consumed.has(n.path));
  const tiles = initial.map((t) => {
    const soil = terminal.filter((n) => n.root === t.tile && n.role === "soil");
    if (ambiguous.has(t.tile) || soil.length !== 1) return t;
    return { ...t, pollutants: soil[0]!.reading.pollutants as Tile["pollutants"] };
  });
  const waste = terminal.filter((n) => n.role === "residue");
  // An ambiguous residue lineage makes a total misleading; report it unavailable.
  const residueStock =
    ambiguous.size || waste.length === 0
      ? null
      : waste.reduce((sum, n) => sum + Object.values(n.reading.pollutants).reduce((a, v) => a + v, 0), 0);
  return { tiles, residueStock, ambiguous: [...ambiguous].sort() };
}
