// Node 24, inside the restricted child only. No submitted path, pack, score or config.
import { readFileSync } from "node:fs";
import { parseLevel } from "@zeroemit/levels";
import { replayTreatment, variation } from "../src/lib/competition.ts";

function challenge(publicSeed?: number) {
  const source = new URL("../../../levels/act-04-the-stations/08-choose-treatment.yaml", import.meta.url);
  const parsed = parseLevel(readFileSync(source, "utf8"));
  if (!parsed.ok) return null;
  if (publicSeed === undefined) return parsed.level;
  if (!Number.isInteger(publicSeed) || publicSeed < 0 || publicSeed > 0xffffffff) return null;
  return variation(parsed.level, publicSeed);
}

// Never return the pack's reference solution, checks or other internal fields.
export function weeklyMap(publicSeed: number) {
  return challenge(publicSeed)?.map ?? null;
}

export function evaluateEntry(code: string, seeds: readonly number[], publicSeed?: number) {
  if (publicSeed !== undefined && seeds.includes(publicSeed)) return null;
  const level = challenge(publicSeed);
  return level ? replayTreatment(level, code, seeds) : null;
}
