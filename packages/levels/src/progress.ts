/**
 * The player's progress (ADR 0017): one JSON object, format 1, shared by the
 * browser game (localStorage) and the CLI (.zeroemit/state.json). No Node or
 * DOM APIs. Fields added after the CLI's first format are optional, so an
 * existing state.json stays valid.
 */

export type Lang = "fr" | "en";

/** The best success of a level: its code and the seed it ran with. */
export interface BestRun {
  code: string;
  seed: number;
  /** Local score, 0 to 100, after the hint penalty. */
  score: number;
}

export interface LevelProgress {
  /** CLI only: the exercise folder, relative to the workspace root. */
  dir?: string;
  done: boolean;
  /** Hints shown so far (0 to 3). Never decreases, even when the code is reset. */
  hints: number;
  /** Filling the reference solution makes this level worth zero on subsequent runs. */
  solutionUsed?: boolean;
  /** Code being written (browser). */
  draft?: string;
  best?: BestRun;
  /** The briefing and the story that follows success were read. */
  seenStory?: boolean;
}

export interface Progress {
  format: 1;
  lang: Lang;
  /** Extra packs, loaded again on start. */
  packs: string[];
  /** The act on screen (browser). */
  act?: number;
  /** Last write, ISO 8601 (browser): tells which side of an import is newer. */
  saved?: string;
  /** Keyed by `<pack>/<level id>`. */
  exercises: Record<string, LevelProgress>;
}

export const PROGRESS_FORMAT = 1;

/** Share of the local score each shown hint removes (balancing, ADR 0017). */
export const HINT_PENALTIES = [0.05, 0.1, 0.2] as const;

/** Local score, 0 to 100, of a success after `hints` hints. */
export function localScore(hints: number): number {
  const removed = HINT_PENALTIES.slice(0, Math.max(0, Math.min(hints, HINT_PENALTIES.length))).reduce((a, b) => a + b, 0);
  return Math.round(100 * (1 - removed));
}

export function emptyProgress(lang: Lang): Progress {
  return { format: 1, lang, packs: [], exercises: {} };
}

export type ProgressParse = { ok: true; progress: Progress } | { ok: false; reason: "format-newer" | "invalid"; detail: string };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const LEVEL_KEYS = new Set(["dir", "done", "hints", "draft", "best", "seenStory", "solutionUsed"]);
const TOP_KEYS = new Set(["format", "lang", "packs", "act", "saved", "exercises", "exported", "game"]);

function levelIssue(key: string, value: unknown): string | null {
  if (!isRecord(value)) return `${key}: not an object`;
  for (const k of Object.keys(value)) if (!LEVEL_KEYS.has(k)) return `${key}: unknown field '${k}'`;
  if (typeof value["done"] !== "boolean") return `${key}.done: not a boolean`;
  const hints = value["hints"];
  if (typeof hints !== "number" || !Number.isInteger(hints) || hints < 0 || hints > 3) return `${key}.hints: not an integer from 0 to 3`;
  for (const k of ["dir", "draft"] as const) if (value[k] !== undefined && typeof value[k] !== "string") return `${key}.${k}: not a string`;
  for (const k of ["seenStory", "solutionUsed"] as const) {
    if (value[k] !== undefined && typeof value[k] !== "boolean") return `${key}.${k}: not a boolean`;
  }
  const best = value["best"];
  if (best !== undefined) {
    if (!isRecord(best) || typeof best["code"] !== "string" || typeof best["seed"] !== "number" || typeof best["score"] !== "number") {
      return `${key}.best: expected { code, seed, score }`;
    }
  }
  return null;
}

/**
 * Validates a progress object (localStorage, an imported file) before any
 * change. A newer format is refused with its own reason.
 */
export function parseProgress(value: unknown): ProgressParse {
  if (!isRecord(value)) return { ok: false, reason: "invalid", detail: "not an object" };
  const format = value["format"];
  if (typeof format === "number" && format > PROGRESS_FORMAT) return { ok: false, reason: "format-newer", detail: `format ${format}` };
  if (format !== PROGRESS_FORMAT) return { ok: false, reason: "invalid", detail: "format: expected 1" };
  for (const k of Object.keys(value)) if (!TOP_KEYS.has(k)) return { ok: false, reason: "invalid", detail: `unknown field '${k}'` };
  if (value["lang"] !== "fr" && value["lang"] !== "en") return { ok: false, reason: "invalid", detail: "lang: expected fr or en" };
  const packs = value["packs"];
  if (!Array.isArray(packs) || !packs.every((p) => typeof p === "string")) return { ok: false, reason: "invalid", detail: "packs: expected a list of strings" };
  if (value["act"] !== undefined && (typeof value["act"] !== "number" || !Number.isInteger(value["act"]))) {
    return { ok: false, reason: "invalid", detail: "act: not an integer" };
  }
  if (value["saved"] !== undefined && (typeof value["saved"] !== "string" || Number.isNaN(Date.parse(value["saved"])))) {
    return { ok: false, reason: "invalid", detail: "saved: not a date" };
  }
  const exercises = value["exercises"];
  if (!isRecord(exercises)) return { ok: false, reason: "invalid", detail: "exercises: not an object" };
  for (const [key, level] of Object.entries(exercises)) {
    const issue = levelIssue(key, level);
    if (issue !== null) return { ok: false, reason: "invalid", detail: issue };
  }
  const progress: Progress = { format: 1, lang: value["lang"], packs: packs as string[], exercises: exercises as Record<string, LevelProgress> };
  if (typeof value["act"] === "number") progress.act = value["act"];
  if (typeof value["saved"] === "string") progress.saved = value["saved"];
  return { ok: true, progress };
}

/**
 * Merges an imported progress into the current one, level by level: `done`
 * if true on either side, the larger `hints`, the better `best`; the draft
 * comes from `newer`.
 */
export function mergeProgress(older: Progress, newer: Progress): Progress {
  const exercises: Record<string, LevelProgress> = { ...older.exercises };
  for (const [key, b] of Object.entries(newer.exercises)) {
    const a = exercises[key];
    if (a === undefined) {
      exercises[key] = b;
      continue;
    }
    const merged: LevelProgress = { ...a, ...b, done: a.done || b.done, hints: Math.max(a.hints, b.hints) };
    const best = [a.best, b.best].filter((x) => x !== undefined).sort((x, y) => y.score - x.score)[0];
    if (best !== undefined) merged.best = best;
    if (a.seenStory === true || b.seenStory === true) merged.seenStory = true;
    if (a.solutionUsed || b.solutionUsed) merged.solutionUsed = true;
    exercises[key] = merged;
  }
  return { ...newer, packs: [...new Set([...older.packs, ...newer.packs])], exercises };
}

/**
 * Merges an imported file into the progress in place (ADR 0017): the side
 * written last gives the drafts; a side without a date counts as older.
 */
export function mergeImported(local: Progress, file: Progress): Progress {
  const time = (p: Progress): number => (p.saved === undefined ? -Infinity : Date.parse(p.saved));
  return time(file) > time(local) ? mergeProgress(local, file) : mergeProgress(file, local);
}

/** The exported file: the progress, plus when and by which version of the game. */
export function exportProgress(progress: Progress, game: string, now: Date): Progress & { exported: string; game: string } {
  return { ...progress, exported: now.toISOString(), game };
}

/** Levels certified, for the summary of an import. */
export function certifiedCount(progress: Progress): number {
  return Object.values(progress.exercises).filter((l) => l.done).length;
}
