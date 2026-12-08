/** Text of `zeroemit list`: the exercises (local levels) of each pack, by act, with progress inside a workspace. */
import type { LoadedPack } from "@zeroemit/levels/node";
import type { Lang } from "./i18n.js";
import { currentExercise, type State } from "./state.js";

export function formatList(packs: readonly LoadedPack[], lang: Lang, state: State | null = null): string {
  const out: string[] = [];
  const current = state === null ? null : currentExercise(state);
  for (const loaded of packs) {
    if (loaded.pack === null) continue;
    out.push(`${loaded.pack.title[lang]} (${loaded.pack.id})`);
    const exercises = loaded.levels.filter((l) => l.level.mode === "local");
    if (exercises.length === 0) {
      out.push(lang === "fr" ? "  aucun exercice en mode local pour l'instant" : "  no local exercise yet");
      continue;
    }
    let act = 0;
    for (const { level } of exercises) {
      if (level.act !== act) {
        act = level.act;
        out.push(`  ${lang === "fr" ? "Acte" : "Act"} ${act}`);
      }
      const key = `${loaded.pack.id}/${level.id}`;
      const mark = state === null ? "" : state.exercises[key]?.done === true ? "✓ " : key === current ? "→ " : "  ";
      out.push(`    ${mark}${`${level.act}.${level.order}`.padEnd(6)}${level.id.padEnd(28)}${level.title[lang]}`);
    }
  }
  return out.join("\n");
}
