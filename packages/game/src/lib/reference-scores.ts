import type { Score } from "./competition.js";

// Public survey runs with the four-core comparison clock at seed zero.
// The reference tests replay all six scripts to verify these values.
export const references: Readonly<Record<string, readonly Score[]>> = {
  "choose-treatment": [
    { depollution: 100 * 241 / 310, wallTime: 1, cost: 5, residue: 79 },
    { depollution: 100 * 233 / 310, wallTime: 1, cost: 7, residue: 143 },
    { depollution: 100 * 229 / 310, wallTime: 2, cost: 7, residue: 139 },
  ],
  "zero-emit-valley": [
    { depollution: 100 * 325 / 450, wallTime: 2, cost: 6, residue: 0 },
    { depollution: 100 * 325 / 450, wallTime: 3, cost: 12, residue: 0 },
    { depollution: 100 * 319 / 450, wallTime: 3, cost: 14, residue: 0 },
  ],
};

// Same order as the valley routes. Stock is useful to compare, never a score axis.
export const valleyCompost = [0, 54, 69] as const;

// The three native configuration fixtures in conformance/config/bridge-* are
// replayed against the fixed survey in queue.test.ts. All times are simulated.
export const bridgeProfiles = [
  { name: "solo", peak: 1, seconds: 6, coreSeconds: 6 },
  { name: "duo", peak: 3, seconds: 2, coreSeconds: 12 },
  { name: "relay", peak: 3, seconds: 2, coreSeconds: 6 },
] as const;
