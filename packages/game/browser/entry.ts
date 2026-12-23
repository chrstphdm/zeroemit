// Node 24, inside the restricted child only. No submitted path, pack, score or config.
import { readFileSync } from "node:fs";
import { parseLevel } from "@zeroemit/levels";
import { replayTreatment } from "../src/lib/competition.ts";

export function evaluateEntry(code: string, seeds: readonly number[]) {
  const challenge = new URL("../../../levels/act-04-the-stations/08-choose-treatment.yaml", import.meta.url);
  const parsed = parseLevel(readFileSync(challenge, "utf8"));
  return parsed.ok ? replayTreatment(parsed.level, code, seeds) : null;
}
