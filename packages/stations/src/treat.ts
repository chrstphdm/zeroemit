/**
 * The treatment of a reading by a station (ADR 0011): integer arithmetic,
 * no randomness. No Node or DOM API: the simulator imports this module.
 */
import { STATION_IDS, STATIONS, SUBSTANCES, TERRAINS, type StationId, type Substance, type Terrain } from "./table.js";

/** A tile reading or a residue reading: same shape as map/tiles/<tile>.json. */
export interface Reading {
  tile: string;
  zone: string;
  terrain: Terrain;
  pollutants: Partial<Record<Substance, number>>;
}

export interface Treatment {
  treated: Reading;
  /** Null for a station without residues. */
  residue: Reading | null;
  duration: number;
  cost: number;
}

export class InvalidReading extends Error {}

export function isStationId(id: string): id is StationId {
  return (STATION_IDS as readonly string[]).includes(id);
}

export function treat(station: StationId, reading: Reading): Treatment {
  const spec = STATIONS[station];
  const terrainFactor = spec.terrain[reading.terrain] ?? 100;
  const removed = new Map<Substance, number>();
  const treated: Reading["pollutants"] = {};
  for (const [id, amount] of Object.entries(reading.pollutants) as [Substance, number][]) {
    const rate = Math.min(100, Math.floor(((spec.efficacy[id] ?? 0) * terrainFactor) / 100));
    const out = Math.floor((amount * rate) / 100);
    removed.set(id, out);
    treated[id] = amount - out;
  }
  let residue: Reading | null = null;
  if (spec.residues.length > 0) {
    const pollutants: Reading["pollutants"] = {};
    for (const r of spec.residues) {
      const total = r.from.reduce((sum, id) => sum + (removed.get(id) ?? 0), 0);
      pollutants[r.id] = Math.floor((total * r.factor) / 100);
    }
    residue = { ...place(reading), pollutants };
  }
  return { treated: { ...place(reading), pollutants: treated }, residue, duration: spec.duration, cost: spec.cost };
}

/** True when the station must be given `--residue`. */
export function hasResidue(station: StationId): boolean {
  return STATIONS[station].residues.length > 0;
}

function place(reading: Reading): Omit<Reading, "pollutants"> {
  return { tile: reading.tile, zone: reading.zone, terrain: reading.terrain };
}

/** The bytes of a reading file: as tileJson in @zeroemit/levels (fixed key order, 2 spaces, final newline). */
export function readingJson(reading: Reading): string {
  return `${JSON.stringify({ ...place(reading), pollutants: reading.pollutants }, null, 2)}\n`;
}

/** Parses and checks a reading file. */
export function parseReading(text: string): Reading {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new InvalidReading("not valid JSON");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new InvalidReading("a reading must be a JSON object");
  const record = value as Record<string, unknown>;
  const extra = Object.keys(record).filter((k) => !["tile", "zone", "terrain", "pollutants"].includes(k));
  if (extra.length > 0) throw new InvalidReading(`unknown field '${extra[0]}'`);
  const { tile, zone, terrain, pollutants } = record;
  if (typeof tile !== "string" || tile === "") throw new InvalidReading("'tile' must be a non-empty string");
  if (typeof zone !== "string" || zone === "") throw new InvalidReading("'zone' must be a non-empty string");
  if (typeof terrain !== "string" || !(TERRAINS as readonly string[]).includes(terrain)) {
    throw new InvalidReading(`'terrain' must be one of ${TERRAINS.join(", ")}`);
  }
  if (typeof pollutants !== "object" || pollutants === null || Array.isArray(pollutants)) {
    throw new InvalidReading("'pollutants' must be an object");
  }
  const checked: Reading["pollutants"] = {};
  for (const [id, amount] of Object.entries(pollutants)) {
    if (!(SUBSTANCES as readonly string[]).includes(id)) throw new InvalidReading(`unknown pollutant '${id}'`);
    if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0) {
      throw new InvalidReading(`'${id}' must be an integer >= 0`);
    }
    checked[id as Substance] = amount;
  }
  return { tile, zone, terrain: terrain as Terrain, pollutants: checked };
}
