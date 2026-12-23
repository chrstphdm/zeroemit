/**
 * The player's progress, in `.zeroemit/state.json` at the root of the
 * workspace created by `zeroemit init`.
 */
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { LevelProgress, Progress } from "@zeroemit/levels";

export const STATE_FILE = ".zeroemit/state.json";

/** One exercise: the shared format (ADR 0017), with its folder always set. */
export interface ExerciseState extends LevelProgress {
  /** Folder relative to the workspace root. */
  dir: string;
}

/**
 * The shared progress format (packages/levels/src/progress.ts). Packs are
 * absolute paths (`--pack`), loaded again by every command; exercises are
 * in playing order.
 */
export interface State extends Progress {
  exercises: Record<string, ExerciseState>;
}

export interface Workspace {
  root: string;
  state: State;
}

/** Finds the workspace containing `from` (its folder or a parent), or null. */
export async function findWorkspace(from: string, rejectLinks = false): Promise<Workspace | null> {
  let dir = resolve(from);
  for (;;) {
    try {
      const file = join(dir, STATE_FILE);
      if (rejectLinks) {
        for (const path of [dir, dirname(file), file]) {
          const node = await lstat(path);
          if (path === file ? !node.isFile() : !node.isDirectory()) throw new Error(path);
        }
      }
      const state = JSON.parse(await readFile(file, "utf8")) as State;
      if (state.format !== 1) throw new Error(`${join(dir, STATE_FILE)}: unknown format ${String(state.format)}`);
      return { root: dir, state };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export async function saveState(workspace: Workspace): Promise<void> {
  const file = join(workspace.root, STATE_FILE);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(workspace.state, null, 2)}\n`);
}

/** The first exercise not done, in playing order. */
export function currentExercise(state: State): string | null {
  return Object.entries(state.exercises).find(([, e]) => !e.done)?.[0] ?? null;
}

/** The exercise whose folder contains `cwd`, else the current one. */
export function targetExercise(workspace: Workspace, cwd: string): string | null {
  const here = resolve(cwd);
  for (const [key, exercise] of Object.entries(workspace.state.exercises)) {
    const dir = join(workspace.root, exercise.dir);
    if (here === dir || here.startsWith(`${dir}/`)) return key;
  }
  return currentExercise(workspace.state);
}
