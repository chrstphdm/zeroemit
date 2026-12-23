/**
 * `zeroemit watch`: runs a cycle on the exercise, then again on every save,
 * until it passes. A passed exercise is marked done in the state and the
 * next one is shown.
 */
import { watch as watchFiles } from "node:fs";
import { join, relative } from "node:path";
import type { Level } from "@zeroemit/levels";
import { formatCycle, runCycle, type CycleTools } from "./cycle.js";
import type { Lang } from "./i18n.js";
import { currentExercise, saveState, type Workspace } from "./state.js";

/** Files that the tools write, or that the player does not edit: never trigger a cycle. */
export function ignored(path: string): boolean {
  const parts = path.split(/[\\/]/);
  return parts.some((p) => p.startsWith(".") || p === "work") || parts[0] === "bin";
}

export interface WatchTarget {
  workspace: Workspace;
  key: string;
  level: Level;
  /** Next exercise, if any, for the message after success. */
  next: { dir: string; title: string } | null;
}

/** Runs one cycle, prints it, and records success. Returns true when the exercise passed. */
export async function cycleOnce(target: WatchTarget, tools: CycleTools, lang: Lang, print: (lines: string[]) => void): Promise<boolean> {
  const { workspace, key, level } = target;
  const exercise = workspace.state.exercises[key]!;
  const dir = join(workspace.root, exercise.dir);
  print([`── ${level.title[lang]} (${exercise.dir}) ──`]);
  const result = await runCycle(level, dir, tools);
  print(formatCycle(result, lang));
  if (result.stage !== "passed") return false;
  exercise.done = true;
  await saveState(workspace);
  const debrief = level.debrief?.[lang].trim();
  if (debrief) print(["", debrief]);
  const next = target.next;
  if (next === null) {
    const complete = currentExercise(workspace.state) === null;
    const message = complete
      ? lang === "fr" ? "Tous les exercices locaux installés sont terminés. Bravo !" : "All installed local exercises are complete. Well done!"
      : lang === "fr" ? "Il reste des exercices locaux. Retrouve-les avec « zeroemit list »." : "Some local exercises remain. Run 'zeroemit list' to find them.";
    print(["", message]);
    return true;
  }
  print([
    "",
    lang === "fr"
        ? `Exercice local suivant : ${next.title}. Va dans ${relative(process.cwd(), join(workspace.root, next.dir)) || "."} et relance « zeroemit watch ».`
        : `Next local exercise: ${next.title}. Go to ${relative(process.cwd(), join(workspace.root, next.dir)) || "."} and run 'zeroemit watch' again.`,
  ]);
  return true;
}

/** Watches the exercise folder; resolves when the exercise passes. */
export function watchExercise(target: WatchTarget, tools: CycleTools, lang: Lang, print: (lines: string[]) => void): Promise<void> {
  const dir = join(target.workspace.root, target.workspace.state.exercises[target.key]!.dir);
  return new Promise((resolve, reject) => {
    let running = false;
    let again = false;
    let timer: NodeJS.Timeout | undefined;
    const waiting = lang === "fr" ? "En attente d'une sauvegarde… (Ctrl-C pour quitter)" : "Waiting for a save… (Ctrl-C to quit)";
    const cycle = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        if (await cycleOnce(target, tools, lang, print)) {
          watcher.close();
          resolve();
          return;
        }
        print(["", waiting]);
      } catch (error) {
        watcher.close();
        reject(error);
        return;
      } finally {
        running = false;
      }
      if (again) {
        again = false;
        void cycle();
      }
    };
    const watcher = watchFiles(dir, { recursive: true }, (_event, file) => {
      if (file === null || ignored(file)) return;
      clearTimeout(timer);
      timer = setTimeout(() => void cycle(), 300);
    });
    void cycle();
  });
}

export function nextAfter(workspace: Workspace, levels: Map<string, Level>, key: string, lang: Lang): WatchTarget["next"] {
  const keys = Object.keys(workspace.state.exercises);
  const rest = keys.slice(keys.indexOf(key) + 1).find((k) => !workspace.state.exercises[k]!.done) ?? null;
  if (rest === null) return null;
  const level = levels.get(rest);
  return { dir: workspace.state.exercises[rest]!.dir, title: level?.title[lang] ?? rest };
}

