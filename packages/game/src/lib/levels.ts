/**
 * The levels embedded in the game: the YAML files of the base pack, parsed
 * at start-up with the same parser as the CLI and the CI.
 */
import { levelSource } from "./level-source.js";
import { parseLevel, parsePack, type Progress, type Level } from "@zeroemit/levels";
import manifest from "../../../../levels/pack.yaml?raw";

const parsed = parsePack(manifest);
if (!parsed.ok) throw new Error(`pack.yaml: ${parsed.issues.map((i) => i.message).join("; ")}`);
export const PACK_ID = parsed.pack.id;
export const PROLOGUE = parsed.pack.prologue ?? [{ id: "tile", title: parsed.pack.title, paragraphs: [] }];
export const ACT_SCREENS = new Map((parsed.pack.acts ?? []).map((screens) => [screens.act, screens]));

/** Acts playable in the browser so far. */
const played = import.meta.glob<string>(["../../../../levels/act-01-*/*.yaml", "../../../../levels/act-02-*/*.yaml", "../../../../levels/act-03-*/*.yaml", "../../../../levels/act-04-*/*.yaml", "../../../../levels/act-05-*/*.yaml", "../../../../levels/act-08-*/*.yaml"], { query: "?raw", import: "default", eager: true });
/** In development only: the example level with channels, to try the Flow band before act 2 (#/sort-join-terrain). */
const examples = import.meta.env.DEV ? import.meta.glob<string>("../../../../levels/examples/*.yaml", { query: "?raw", import: "default", eager: true }) : {};
const sources = { ...played, ...examples };

export interface GameLevel {
  /** `<pack>/<level id>`, the progress key (ADR 0017). */
  key: string;
  level: Level;
  editable: string;
  /** Starter content of the one file the player changes. */
  starter: string;
  /** Reference answer for the same launch directory. */
  solution: string;
  /** The other files of the launch directory (tiles, data files, config). */
  files: Record<string, string>;
  /** A development example, reached by its address only: never the next level. */
  example: boolean;
}

function load(): GameLevel[] {
  const out: GameLevel[] = [];
  for (const [path, text] of Object.entries(sources)) {
    const parsed = parseLevel(text);
    if (!parsed.ok) throw new Error(`${path}: ${parsed.issues.map((i) => i.message).join("; ")}`);
    const { level } = parsed;
    if (level.mode !== "browser") continue;
    out.push({ key: `${PACK_ID}/${level.id}`, level, ...levelSource(level), example: path in examples });
  }
  return out.sort((a, b) => a.level.act - b.level.act || a.level.order - b.level.order);
}

export const LEVELS: readonly GameLevel[] = load();

/** Act number to its levels, in playing order; development examples are not part of an act. */
export function levelsOfAct(act: number): GameLevel[] {
  return LEVELS.filter((l) => l.level.act === act && !l.example);
}

export const ACT_COUNT = 10;

// Keep retired exercises in exports, but never mix their marks with live missions.
export function campaignCount(progress: Progress): number {
  return LEVELS.filter(l => !l.example && progress.exercises[l.key]?.done).length;
}

// Old bookmarks can resume the investigation without loading a profile as main.nf.
const retired = new Set(["regional-queue", "station-resources", "retry-upstream", "three-slots", "bridge-survey"]);
export function resumeInvestigation(id: string, done: (key: string) => boolean): GameLevel | undefined {
  if (!retired.has(id)) return undefined;
  const act = levelsOfAct(8);
  return act.find(l => !done(l.key)) ?? act.at(-1);
}
