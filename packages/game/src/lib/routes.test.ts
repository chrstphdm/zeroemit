import { join } from "node:path";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { landmarks, routes } from "./routes.js";

const pack = await loadPack(join(import.meta.dirname, "../../../../levels"));
const levels = pack.levels.filter(({ file, level }) => file.startsWith("act-") && level.mode === "browser")
  .map(({ level }) => level).sort((a, b) => a.act - b.act || a.order - b.order);

it("gives every browser mission a distinct, reachable point on its act's map", () => {
  expect(Object.keys(routes).sort()).toEqual(levels.map(l => l.id).sort());
  for (const level of levels) {
    const p = routes[level.id]!;
    expect(p.x).toBeGreaterThan(30);
    expect(p.x).toBeLessThan(770);
    expect(p.y).toBeGreaterThan(30);
    expect(p.y).toBeLessThan(470);
    expect(p.fr.trim()).not.toBe("");
    expect(p.en.trim()).not.toBe("");
    for (const other of levels.filter(o => o.act === level.act && o.order < level.order)) {
      const q = routes[other.id]!;
      expect(Math.hypot(p.x - q.x, p.y - q.y), level.id + " / " + other.id).toBeGreaterThan(54);
    }
  }
});

it("starts the next act where the previous route ended", () => {
  for (const [i, level] of levels.entries()) {
    const previous = levels[i - 1];
    if (!previous || previous.act === level.act) continue;
    expect(routes[level.id]).toEqual(routes[previous.id]);
  }
});

it("never gives a stop the name of a landmark drawn elsewhere on the map", () => {
  for (const [id, stop] of Object.entries(routes)) {
    for (const mark of landmarks) {
      const elsewhere = stop.x !== mark.x || stop.y !== mark.y;
      for (const lang of ["fr", "en"] as const) {
        if (elsewhere) expect(stop[lang], id).not.toBe(mark[lang]);
      }
    }
  }
});
