/**
 * The workspace commands: init, sync, hint, reset. Each returns its exit code and
 * its text instead of printing, so that tests can run them.
 */
import { lstat, mkdir, mkdtemp, readdir, rename, rm, rmdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { isSafeRelativePath, parseProgress, type Level } from "@zeroemit/levels";
import type { LoadedPack } from "@zeroemit/levels/node";
import type { CycleTools } from "./cycle.js";
import { exerciseDir, needsImage, writeExercise } from "./exercise.js";
import { IMAGE_TEXT } from "./image.js";
import type { Lang } from "./i18n.js";
import { loadPacks } from "./packs.js";
import { findWorkspace, saveState, STATE_FILE, targetExercise, type State, type Workspace } from "./state.js";
import { cycleOnce, nextAfter, watchExercise, type WatchTarget } from "./watch.js";

export interface Output {
  code: number;
  out: string[];
  err: string[];
}

const ok = (out: string[]): Output => ({ code: 0, out, err: [] });
const fail = (err: string[], code = 1): Output => ({ code, out: [], err });

export const DEFAULT_WORKSPACE = "zeroemit-exercises";

function notInWorkspace(lang: Lang): Output {
  return fail([
    lang === "fr"
      ? "zeroemit : ce dossier n'est pas un dossier d'exercices. Lance d'abord « zeroemit init »."
      : "zeroemit: this folder is not an exercise folder. Run 'zeroemit init' first.",
  ]);
}

/** Local levels of the loaded packs, keyed `<pack>/<level id>`, in playing order. */
function exercisesOf(packs: readonly LoadedPack[]): Map<string, { packId: string; level: Level }> {
  const out = new Map<string, { packId: string; level: Level }>();
  for (const loaded of packs) {
    if (loaded.pack === null) continue;
    for (const { level } of loaded.levels) {
      if (level.mode === "local") out.set(`${loaded.pack.id}/${level.id}`, { packId: loaded.pack.id, level });
    }
  }
  return out;
}

export async function init(cwd: string, target: string | undefined, extraPacks: string[], lang: Lang): Promise<Output> {
  const root = resolve(cwd, target ?? DEFAULT_WORKSPACE);
  const existing = await readdir(root).catch(() => null);
  if (existing !== null && existing.length > 0) {
    return fail([lang === "fr" ? `zeroemit : ${root} existe déjà et n'est pas vide.` : `zeroemit: ${root} already exists and is not empty.`]);
  }
  const packDirs = extraPacks.map((p) => resolve(cwd, p));
  const { packs, errors } = await loadPacks(packDirs);
  if (errors.length > 0) return fail(errors);
  const exercises = exercisesOf(packs);
  if (exercises.size === 0) return fail([lang === "fr" ? "zeroemit : aucun exercice en mode local." : "zeroemit: no local exercise."]);

  const state: State = { format: 1, lang, packs: packDirs, exercises: {} };
  await mkdir(root, { recursive: true });
  for (const [key, { packId, level }] of exercises) {
    const dir = exerciseDir(packId, level);
    await writeExercise(level, join(root, dir), lang);
    state.exercises[key] = { dir, done: false, hints: 0 };
  }
  await saveState({ root, state });
  const first = Object.values(state.exercises)[0]!.dir;
  const where = relative(cwd, root) || ".";
  return ok(
    lang === "fr"
      ? [`${exercises.size} exercice(s) créé(s) dans ${where}.`, `Pour commencer : cd ${join(where, first)}, lis README.md, puis lance « zeroemit watch ».`]
      : [`${exercises.size} exercise(s) created in ${where}.`, `To start: cd ${join(where, first)}, read README.md, then run 'zeroemit watch'.`],
  );
}

/** Unlike stat, lstat also detects a dangling symbolic link at the destination. */
async function existing(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Install only new keys. Reconstruct the playing order without touching old exercise files. */
export async function sync(cwd: string, lang: Lang): Promise<Output> {
  const fr = lang === "fr";
  const conflict = (path: string) => fail([fr
    ? `Synchronisation refusée. Vérifie le chemin existant ou le lien symbolique « ${path} ».`
    : `Sync refused. Check the existing path or symbolic link '${path}'.`]);
  try {
    const workspace = await findWorkspace(cwd, true);
    if (!workspace) return notInWorkspace(lang);
    const { root, state } = workspace;
    if (!parseProgress(state).ok || Object.values(state.exercises).some((entry) => !entry.dir || !isSafeRelativePath(entry.dir))) {
      return fail([fr ? "Progression locale invalide." : "Invalid local progress."]);
    }
    for (const path of state.packs) {
      if ((await existing(path))?.isSymbolicLink() || (await existing(join(path, "pack.yaml")))?.isSymbolicLink()) return conflict(path);
    }
    const { packs, errors } = await loadPacks(state.packs);
    if (errors.length) return fail(errors);
    const exercises: State["exercises"] = Object.create(null);
    const additions: { dir: string; level: Level }[] = [];
    const folders = new Set<string>();
    const reserved = new Set(Object.values(state.exercises).map((entry) => entry.dir));
    for (const [key, { packId, level }] of exercisesOf(packs)) {
      if (state.exercises[key]) {
        exercises[key] = state.exercises[key];
        continue;
      }
      const dir = exerciseDir(packId, level);
      const parent = join(root, packId);
      const folder = await existing(parent);
      if (folder && !folder.isDirectory()) return conflict(packId);
      if (!folder) folders.add(parent);
      if (reserved.has(dir) || (await existing(join(root, dir)))) return conflict(dir);
      exercises[key] = { dir, done: false, hints: 0 };
      additions.push({ dir, level });
    }
    if (!additions.length) return ok([fr ? "Exercices à jour." : "Exercises up to date."]);
    // Keep progress even if an older exercise is no longer offered by its pack.
    for (const [key, entry] of Object.entries(state.exercises)) exercises[key] ??= entry;

    const temp = await mkdtemp(join(root, ".zeroemit", "sync-"));
    const created: string[] = [];
    const parents: string[] = [];
    try {
      await saveState({ root: temp, state: { ...state, exercises } });
      for (const folder of folders) {
        await mkdir(folder);
        parents.push(folder);
      }
      for (const { dir, level } of additions) {
        const path = join(root, dir);
        await mkdir(path); // Exclusive, even if a directory appeared after preflight.
        created.push(path);
        await writeExercise(level, path, state.lang);
      }
      const current = await findWorkspace(root, true);
      if (current?.root !== root || JSON.stringify(current.state) !== JSON.stringify(state)) throw new Error(STATE_FILE);
      await rename(join(temp, STATE_FILE), join(root, STATE_FILE));
    } catch (error) {
      for (const path of created) await rm(path, { recursive: true, force: true });
      for (const path of parents) await rmdir(path).catch(() => undefined);
      throw error;
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
    const dirs = additions.map(({ dir }) => dir);
    const plural = dirs.length === 1 ? "" : "s";
    const count = fr ? `${dirs.length} exercice${plural} ajouté${plural}.` : `${dirs.length} exercise${plural} added.`;
    return ok([count, ...dirs]);
  } catch (error) {
    return fail([fr ? "Synchronisation impossible." : "Could not sync exercises.", (error as Error).message]);
  }
}

/** The workspace, the exercise to act on (from the folder, else the current one) and its level. */
async function resolveExercise(
  cwd: string,
  lang: Lang,
): Promise<Output | { workspace: Workspace; key: string; level: Level; levels: Map<string, Level> }> {
  const workspace = await findWorkspace(cwd);
  if (workspace === null) return notInWorkspace(lang);
  const key = targetExercise(workspace, cwd);
  if (key === null) return ok([lang === "fr" ? "Tous les exercices sont terminés. Bravo !" : "All exercises are done. Well done!"]);
  const { packs, errors } = await loadPacks(workspace.state.packs);
  if (errors.length > 0) return fail(errors);
  const all = exercisesOf(packs);
  const levels = new Map([...all].map(([k, v]) => [k, v.level]));
  const level = levels.get(key);
  if (level === undefined) return fail([lang === "fr" ? `zeroemit : l'exercice ${key} n'existe plus dans les packs.` : `zeroemit: exercise ${key} is no longer in the packs.`]);
  return { workspace, key, level, levels };
}

export async function hint(cwd: string, lang: Lang): Promise<Output> {
  const found = await resolveExercise(cwd, lang);
  if ("code" in found) return found;
  const { workspace, key, level } = found;
  const exercise = workspace.state.exercises[key]!;
  const total = level.hints.length;
  const n = Math.min(exercise.hints + 1, total);
  exercise.hints = n;
  await saveState(workspace);
  const label = lang === "fr" ? `Indice ${n}/${total}` : `Hint ${n}/${total}`;
  const last = n === total ? (lang === "fr" ? " (dernier indice)" : " (last hint)") : "";
  return ok([`${level.title[lang]} — ${label}${last}`, level.hints[n - 1]![lang]]);
}

export async function reset(cwd: string, lang: Lang): Promise<Output> {
  const found = await resolveExercise(cwd, lang);
  if ("code" in found) return found;
  const { workspace, key, level } = found;
  const dir = workspace.state.exercises[key]!.dir;
  const written = await writeExercise(level, join(workspace.root, dir), lang);
  return ok([
    lang === "fr" ? `${dir} : code de départ remis (${written.length} fichiers).` : `${dir}: starting code restored (${written.length} files).`,
    lang === "fr" ? "Les autres fichiers (work/, résultats) n'ont pas été touchés." : "Other files (work/, results) were left untouched.",
  ]);
}

/**
 * `zeroemit watch`: one cycle with `once` (exit 0 when the exercise passes,
 * 1 otherwise), else watch the folder until it passes. An exercise whose
 * stations run in a container first gets the stations image (ADR 0034).
 */
export async function watch(cwd: string, lang: Lang, once: boolean, tools: CycleTools, print: (lines: string[]) => void): Promise<Output> {
  const found = await resolveExercise(cwd, lang);
  if ("code" in found) return found;
  const { workspace, key, level, levels } = found;
  if (needsImage(level)) {
    const image = await tools.ensureImage(() => print([IMAGE_TEXT.building[lang]]));
    if (image.status === "no-apptainer") return fail([IMAGE_TEXT.noApptainer[lang]]);
    if (image.status === "failed") return fail([IMAGE_TEXT.failed[lang], image.output.trimEnd()]);
    if (image.status === "built") print([IMAGE_TEXT.built[lang]]);
  }
  const target: WatchTarget = { workspace, key, level, next: nextAfter(workspace, levels, key, lang) };
  if (once) return { code: (await cycleOnce(target, tools, lang, print)) ? 0 : 1, out: [], err: [] };
  await watchExercise(target, tools, lang, print);
  return ok([]);
}

export interface ListInput {
  packs: LoadedPack[];
  /** The workspace state, when run inside one: adds the progress marks. */
  state: State | null;
}

/** Packs for `list`: those of the workspace, if any, plus `--pack`. */
export async function listInput(cwd: string, extraPacks: string[]): Promise<{ input: ListInput; errors: string[] }> {
  const workspace = await findWorkspace(cwd);
  const dirs = [...(workspace?.state.packs ?? []), ...extraPacks.map((p) => resolve(cwd, p))];
  const { packs, errors } = await loadPacks([...new Set(dirs)]);
  return { input: { packs, state: workspace?.state ?? null }, errors };
}

