/**
 * Values of the treatment stations (ADR 0011). Tuning them is balance work
 * and needs no ADR; the PR then updates the table of docs/02-univers.md
 * and re-records the conformance outputs. All values are integers.
 */

/** Pollutants of the glossary (docs/02-univers.md). */
export const POLLUTANTS = ["oil", "metals", "plastics", "solvents", "forever"] as const;
/** Residues left by stations (ADR 0011); a residue reading can be treated too. */
export const RESIDUES = ["sludge", "spent_filters", "stored_metals", "emissions", "soaked_booms"] as const;
export const SUBSTANCES = [...POLLUTANTS, ...RESIDUES] as const;
export type Substance = (typeof SUBSTANCES)[number];

export const TERRAINS = ["sand", "clay", "rock", "marsh", "urban"] as const;
export type Terrain = (typeof TERRAINS)[number];

export const STATION_IDS = ["sieve", "separator", "filter", "extractor", "digester", "incinerator"] as const;
export type StationId = (typeof STATION_IDS)[number];
export type Residue = (typeof RESIDUES)[number];

export interface StationSpec {
  /** Percentage removed per substance; absent means 0. */
  efficacy: Partial<Record<Substance, number>>;
  /** Percentage applied to the efficacy per terrain; absent means 100. */
  terrain: Partial<Record<Terrain, number>>;
  /** Residues produced: from the amounts removed of `from`, times `factor` %. */
  residues: { id: Residue; from: Substance[]; factor: number }[];
  /** Simulated seconds per reading. */
  duration: number;
  /** Cost units per reading. */
  cost: number;
}

const everythingBut = (excluded: Substance[], rate: number): Partial<Record<Substance, number>> =>
  Object.fromEntries(SUBSTANCES.filter((s) => !excluded.includes(s)).map((s) => [s, rate]));

export const STATIONS: Record<StationId, StationSpec> = {
  sieve: { efficacy: { plastics: 90 }, terrain: { clay: 80 }, residues: [], duration: 10, cost: 1 },
  separator: {
    efficacy: { oil: 80, solvents: 60 },
    terrain: { clay: 70, marsh: 80 },
    residues: [{ id: "sludge", from: ["oil", "solvents"], factor: 100 }],
    duration: 30,
    cost: 3,
  },
  filter: {
    efficacy: { solvents: 85, forever: 40 },
    terrain: { urban: 90 },
    residues: [{ id: "spent_filters", from: ["solvents", "forever"], factor: 100 }],
    duration: 15,
    cost: 3,
  },
  extractor: {
    efficacy: { metals: 90 },
    terrain: { rock: 70, clay: 85 },
    residues: [{ id: "stored_metals", from: ["metals"], factor: 100 }],
    duration: 60,
    cost: 8,
  },
  digester: { efficacy: { oil: 60, sludge: 80 }, terrain: { marsh: 120, urban: 80 }, residues: [], duration: 90, cost: 1 },
  incinerator: {
    efficacy: everythingBut(["metals", "stored_metals", "soaked_booms"], 95),
    terrain: {},
    residues: [{ id: "emissions", from: SUBSTANCES.filter(s=>s!=="soaked_booms"), factor: 50 }],
    duration: 5,
    cost: 15,
  },
};
