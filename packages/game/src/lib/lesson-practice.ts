import type { Ast, RunResult } from "@zeroemit/sim";
import { checkInputs } from "./lesson-inputs.js";
import { checkInvestigation } from "./lesson-investigation.js";
import { checkChannels } from "./lesson-channels.js";
import { checkStations } from "./lesson-stations.js";

export type PracticeReplay = {
  code: string;
  execute: (code: string, files: Record<string, string>) => RunResult;
};

/** Campaign policy stays outside the evaluator, file format and simulator. */
export function checkPractice(
  id: string, script: Ast.ScriptNode | null, result: RunResult,
  files: Readonly<Record<string, string>>, replay?: PracticeReplay,
): boolean {
  if (!script || result.status !== "success" || result.trace.truncated) return false;
  switch (id) {
    case "a-tile-reading":
    case "pollutants-map":
    case "is-it-polluted":
    case "total-pollution":
    case "sort-the-plot":
    case "the-old-notebook":
    case "the-mission-list":
      return !!replay && (id !== "the-mission-list" || checkChannels(id, result)) &&
        checkInputs(id, replay.code, script, source => replay.execute(source, { ...files }));
    case "share-the-sieve":
      return !!replay && checkStations(id, script, result) &&
        checkInvestigation(id, files, other => replay.execute(replay.code, other),
          next => checkStations(id, script, next));
    case "one-then-fifty":
    case "id-and-zone":
    case "before-and-after":
    case "two-teams":
    case "skip-clean-tiles":
    case "the-mission-sheet":
    case "one-pipe-per-pollutant":
    case "the-land-register":
    case "one-barrier-per-zone":
    case "the-workshop-catalogue":
    case "the-plot-report":
    case "beach-readings":
    case "fork-survey":
    case "willow-sample":
    case "drone-transect":
    case "bridge-evidence":
      return !!replay && (id === "willow-sample" ? checkStations(id, script, result) : checkChannels(id, result)) &&
        checkInvestigation(id, files, other => replay.execute(replay.code, other));
    default:
      return checkStations(id, script, result);
  }
}
