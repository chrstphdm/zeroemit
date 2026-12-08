/**
 * Identifiers from the glossary in docs/02-univers.md.
 * Add new terms there first, then here: never invent them in a level.
 */

export const POLLUTANTS = ["oil", "metals", "plastics", "solvents", "forever"] as const;
export type Pollutant = (typeof POLLUTANTS)[number];

export const TERRAINS = ["sand", "clay", "rock", "marsh", "urban"] as const;
export type Terrain = (typeof TERRAINS)[number];
