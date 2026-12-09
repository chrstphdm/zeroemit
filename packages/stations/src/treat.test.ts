import { readFileSync } from "node:fs";
import { POLLUTANTS as LEVEL_POLLUTANTS, STATIONS as LEVEL_STATIONS, TERRAINS as LEVEL_TERRAINS, tileJson } from "@zeroemit/levels";
import { describe, expect, it } from "vitest";
import { POLLUTANTS, STATION_IDS, TERRAINS } from "./table.js";
import { InvalidReading, parseReading, readingJson, treat, type Reading } from "./treat.js";

const at = (terrain: Reading["terrain"], pollutants: Reading["pollutants"]): Reading => ({ tile: "A01", zone: "A", terrain, pollutants });

describe("treat (values worked out by hand from ADR 0011)", () => {
  it("separator on sand: 80 % of oil, sludge = oil removed", () => {
    const r = treat("separator", at("sand", { oil: 42 }));
    expect(r.treated.pollutants).toEqual({ oil: 9 });
    expect(r.residue?.pollutants).toEqual({ sludge: 33 });
    expect([r.duration, r.cost]).toEqual([30, 3]);
  });

  it("separator on clay: rate floor(80 × 70 / 100) = 56 %, other pollutants untouched", () => {
    const r = treat("separator", at("clay", { oil: 18, metals: 6 }));
    expect(r.treated.pollutants).toEqual({ oil: 8, metals: 6 });
    expect(r.residue?.pollutants).toEqual({ sludge: 10 });
  });

  it("digester on marsh: rates capped at 100 %, treats sludge, no residue", () => {
    const r = treat("digester", at("marsh", { oil: 50, sludge: 10 }));
    expect(r.treated.pollutants).toEqual({ oil: 14, sludge: 1 });
    expect(r.residue).toBeNull();
  });

  it("incinerator: 95 % of everything but metals, emissions = half of what it removed", () => {
    const r = treat("incinerator", at("urban", { metals: 6, solvents: 12, forever: 7 }));
    expect(r.treated.pollutants).toEqual({ metals: 6, solvents: 1, forever: 1 });
    expect(r.residue?.pollutants).toEqual({ emissions: 8 });
  });

  it("extractor on rock, filter, sieve on clay", () => {
    const extractor = treat("extractor", at("rock", { metals: 10 }));
    expect([extractor.treated.pollutants, extractor.residue?.pollutants]).toEqual([{ metals: 4 }, { stored_metals: 6 }]);
    const filter = treat("filter", at("sand", { solvents: 12 }));
    expect([filter.treated.pollutants, filter.residue?.pollutants]).toEqual([{ solvents: 2 }, { spent_filters: 10 }]);
    expect(treat("sieve", at("clay", { plastics: 20 })).treated.pollutants).toEqual({ plastics: 6 });
  });

  it("writes a residue at 0, keeps zeros and the key order", () => {
    const r = treat("separator", at("sand", { metals: 3, oil: 0 }));
    expect(Object.entries(r.treated.pollutants)).toEqual([["metals", 3], ["oil", 0]]);
    expect(r.residue?.pollutants).toEqual({ sludge: 0 });
  });

  it("keeps the tile, zone and terrain", () => {
    const r = treat("filter", { tile: "B07", zone: "B", terrain: "rock", pollutants: { solvents: 1 } });
    expect(r.treated).toMatchObject({ tile: "B07", zone: "B", terrain: "rock" });
    expect(r.residue).toMatchObject({ tile: "B07", zone: "B", terrain: "rock" });
  });

  it("never increases a concentration and never goes below zero", () => {
    for (const station of STATION_IDS) {
      for (const terrain of TERRAINS) {
        for (const amount of [0, 1, 7, 99, 1000]) {
          const reading = at(terrain, { oil: amount, metals: amount, plastics: amount, solvents: amount, forever: amount, sludge: amount });
          for (const [id, left] of Object.entries(treat(station, reading).treated.pollutants)) {
            expect(left, `${station} ${terrain} ${id}`).toBeGreaterThanOrEqual(0);
            expect(left).toBeLessThanOrEqual(amount);
          }
        }
      }
    }
  });
});

describe("reading files", () => {
  it("are written with the bytes of map/tiles/<tile>.json", () => {
    const tile = { tile: "A02", zone: "A", terrain: "clay" as const, pollutants: { oil: 18, metals: 6 } };
    expect(readingJson(tile)).toBe(tileJson(tile));
    expect(parseReading(tileJson(tile))).toEqual(tile);
  });

  it.each([
    ["{", "not valid JSON"],
    ["[]", "a reading must be a JSON object"],
    ['{"tile":"A01","zone":"A","terrain":"sand","pollutants":{},"x":1}', "unknown field 'x'"],
    ['{"tile":"A01","zone":"A","terrain":"lava","pollutants":{}}', "'terrain' must be one of sand, clay, rock, marsh, urban"],
    ['{"tile":"A01","zone":"A","terrain":"sand","pollutants":{"mud":1}}', "unknown pollutant 'mud'"],
    ['{"tile":"A01","zone":"A","terrain":"sand","pollutants":{"oil":1.5}}', "'oil' must be an integer >= 0"],
    ['{"tile":"A01","zone":"A","terrain":"sand","pollutants":{"oil":-1}}', "'oil' must be an integer >= 0"],
  ])("refuses %s", (text, message) => {
    expect(() => parseReading(text)).toThrow(new InvalidReading(message));
  });
});

describe("glossary", () => {
  it("has the pollutants, terrains and stations of @zeroemit/levels", () => {
    expect([...POLLUTANTS]).toEqual([...LEVEL_POLLUTANTS]);
    expect([...TERRAINS]).toEqual([...LEVEL_TERRAINS]);
    expect([...STATION_IDS]).toEqual([...LEVEL_STATIONS]);
  });

  it.each(["index.ts", "table.ts", "treat.ts", "command.ts"])("%s imports no Node module", (file) => {
    expect(readFileSync(new URL(file, import.meta.url), "utf8")).not.toMatch(/from\s+["']node:/);
  });
});
