/**
 * The player's progress in the browser (ADR 0017): one versioned object in
 * localStorage, written on each success and hint, and shortly after typing.
 * Another tab's write reloads this one (`storage` event).
 */
import { emptyProgress, exportProgress, localScore, mergeImported, parseProgress, type Lang, type LevelProgress, type Progress } from "@zeroemit/levels";

export const STORAGE_KEY = "zeroemit:progress:v1";
const DRAFT_DELAY_MS = 600;

function storage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    s.setItem(`${STORAGE_KEY}:probe`, "1");
    s.removeItem(`${STORAGE_KEY}:probe`);
    return s;
  } catch {
    return null;
  }
}

function browserLang(): Lang {
  return globalThis.navigator?.language?.toLowerCase().startsWith("fr") === false ? "en" : "fr";
}

function read(s: Storage | null): Progress {
  const raw = s?.getItem(STORAGE_KEY) ?? null;
  if (raw === null) return emptyProgress(browserLang());
  try {
    const parsed = parseProgress(JSON.parse(raw));
    if (parsed.ok) return parsed.progress;
  } catch {
    // Unreadable: start again, but keep the old value aside.
  }
  s?.setItem(`${STORAGE_KEY}:unreadable`, raw);
  return emptyProgress(browserLang());
}

class ProgressStore {
  readonly #storage = storage();
  /** False when the browser refuses localStorage (private mode, policy). */
  readonly persistent = this.#storage !== null;
  value = $state<Progress>(read(this.#storage));
  /** Set when another tab changed the progress. */
  reloadedFromOtherTab = $state(false);
  #draftTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    globalThis.addEventListener?.("storage", (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      this.value = read(this.#storage);
      this.reloadedFromOtherTab = true;
    });
  }

  #save(): void {
    if (this.#draftTimer !== null) clearTimeout(this.#draftTimer);
    this.#draftTimer = null;
    this.value.saved = new Date().toISOString();
    try {
      this.#storage?.setItem(STORAGE_KEY, JSON.stringify(this.value));
    } catch {
      // Quota exceeded: the game goes on, the progress is not kept.
    }
  }

  level(key: string): LevelProgress {
    return this.value.exercises[key] ?? { done: false, hints: 0 };
  }

  #update(key: string, change: (level: LevelProgress) => LevelProgress): void {
    this.value.exercises[key] = change(this.level(key));
  }

  setLang(lang: Lang): void {
    this.value.lang = lang;
    this.#save();
  }

  setAct(act: number): void {
    this.value.act = act;
    this.#save();
  }

  /** Keeps the code being written, saved shortly after the last keystroke. */
  setDraft(key: string, code: string): void {
    this.#update(key, (l) => ({ ...l, draft: code }));
    if (this.#draftTimer !== null) clearTimeout(this.#draftTimer);
    this.#draftTimer = setTimeout(() => this.#save(), DRAFT_DELAY_MS);
  }

  clearDraft(key: string): void {
    this.#update(key, ({ draft: _draft, ...l }) => l);
    this.#save();
  }

  /** Save the solution and its cost together, even if the player immediately reloads. */
  useSolution(key: string, code: string): void {
    this.#update(key, (l) => ({ ...l, solutionUsed: true, draft: code }));
    this.#save();
  }

  /** One more hint shown; the count never goes down. */
  showHint(key: string): void {
    this.#update(key, (l) => ({ ...l, hints: Math.min(3, l.hints + 1) }));
    this.#save();
  }

  seeStory(key: string): void {
    this.#update(key, (l) => ({ ...l, seenStory: true }));
    this.#save();
  }

  /** A success: done, and the best run kept if this one scores higher. Returns the score. */
  succeed(key: string, code: string, seed: number): number {
    const level = this.level(key);
    const score = level.solutionUsed ? 0 : localScore(level.hints);
    const best = level.best === undefined || score > level.best.score ? { code, seed, score } : level.best;
    this.#update(key, (l) => ({ ...l, done: true, best }));
    this.#save();
    return score;
  }

  /** An imported file (already validated): replaces the progress, or is merged into it. */
  import(file: Progress, how: "replace" | "merge"): void {
    this.value = how === "replace" ? structuredClone(file) : mergeImported($state.snapshot(this.value), file);
    this.#save();
  }

  /** The file to download: the progress, dated, with the game's version. */
  exported(): string {
    this.flush();
    return `${JSON.stringify(exportProgress($state.snapshot(this.value), __GAME_VERSION__, new Date()), null, 2)}\n`;
  }

  flush(): void {
    if (this.#draftTimer !== null) this.#save();
  }
}

export const progress = new ProgressStore();
