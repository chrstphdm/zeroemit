import { parseLevel } from "@zeroemit/levels";
import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { routeNote } from "./i18n.js";

const levels = globSync("act-0[1-5]*/*.yaml", { cwd: new URL("../../../../levels/", import.meta.url), withFileTypes: true })
  .map((file) => {
    const result = parseLevel(readFileSync(`${file.parentPath}/${file.name}`, "utf8"));
    if (!result.ok) throw new Error(file.name);
    return result.level;
  });

it("shows only the ten mission-specific rules in both languages", () => {
  for (const lang of ["fr", "en"] as const) {
    const visible = levels.filter((level) => routeNote(lang, level) !== null);
    expect(visible.map((level) => `${level.act}.${level.order}`).sort()).toEqual([
      "1.1", "1.3", "1.5", "3.1", "4.1", "4.6", "4.8", "5.3", "5.5", "5.6",
    ]);
    for (const level of visible) expect(routeNote(lang, level)).toContain(String(level.map.threshold));
  }
});

/** The value a mission's own check enforces, when the note states a target or a limit. */
function checked(id: string): { level: (typeof levels)[number]; value: number } {
  const level = levels.find((item) => item.id === id)!;
  for (const check of level.checks) {
    if ("shared_resource" in check) return { level, value: check.shared_resource.threshold };
    if ("treatment_budget" in check) return { level, value: check.treatment_budget.max_remaining };
  }
  throw new Error(id + " has no check that sets its rule");
}

it("states the target and the limit that the checks of 4.6, 4.8 and 5.5 enforce", () => {
  for (const id of ["share-the-culture", "choose-treatment", "zero-emit-valley"]) {
    const { level, value } = checked(id);
    expect(level.map.threshold, id).toBe(value);
    for (const lang of ["fr", "en"] as const) expect(routeNote(lang, level)).toContain(String(value));
  }
  // 4.6 hands its target to the stations as a shared value in the code.
  const culture = checked("share-the-culture");
  for (const code of [culture.level.starter, culture.level.solution]) {
    const text = typeof code === "string" ? code : Object.values(code).join("\n");
    expect(text).toContain(`channel.value(${culture.value})`);
  }
});

it("follows the checks, not the map, for 4.6, 4.8 and 5.5", () => {
  for (const id of ["share-the-culture", "choose-treatment", "zero-emit-valley"]) {
    const { level, value } = checked(id);
    const moved = { ...level, map: { ...level.map, threshold: value + 7 } };
    expect(routeNote("fr", moved)).toContain(String(value));
    expect(routeNote("fr", moved)).not.toContain(String(value + 7));
  }
});

it("uses the launch threshold and budget for the sieve route", () => {
  const level = levels.find((item) => item.id === "sieve-on-demand")!;
  const route = { ...level, launch: { params: { threshold: 60, budget: 3 } } };
  expect(routeNote("fr", route)).toBe("3 passages au-delà de 60 unités de plastique");
  expect(routeNote("en", route)).toBe("3 stops above 60 units of plastic");
});

it("keeps the truck stops separate from the riverside detours, including both boundaries", () => {
  const truck = levels.find(l => l.id === "is-it-polluted")!;
  const survey = levels.find(l => l.id === "total-pollution")!;
  const path = levels.find(l => l.id === "sort-the-plot")!;
  expect(truck.map.threshold).toBe(10);
  expect(path.map.threshold).toBe(20);
  expect(path.map.tiles).toEqual(survey.map.tiles);
  const oil = truck.map.tiles.map(t => t.pollutants.oil ?? 0);
  expect(oil).toContain(truck.map.threshold);
  const totals = survey.map.tiles.map(t => Object.values(t.pollutants).reduce((a, b) => a + b, 0));
  expect(totals).toContain(path.map.threshold);
  const stops = truck.map.tiles.filter((_, i) => oil[i]! > truck.map.threshold).map(t => t.tile);
  const detours = path.map.tiles.filter((_, i) => totals[i]! > path.map.threshold);
  expect(truck.checks).toContainEqual({ stdout: { lines: stops } });
  expect(survey.checks).toContainEqual({ stdout: { lines: [
    ...survey.map.tiles.map((t, i) => t.tile + ": " + totals[i]),
    String(totals.reduce((a, b) => a + b, 0)),
  ] } });
  expect(path.checks).toContainEqual({ stdout: { lines: [
    detours.map(t => t.tile).join(", "),
    ...[...new Set(detours.map(t => t.zone))].map(zone =>
      "Zone " + zone + ": " + detours.filter(t => t.zone === zone).length),
  ] } });
});
