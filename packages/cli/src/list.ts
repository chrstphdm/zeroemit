/** Text of `zeroemit list`: the exercises (local levels) of each pack, by act. */
import type { LoadedPack } from "@zeroemit/levels/node";
import type { Lang } from "./i18n.js";

export function formatList(packs: readonly LoadedPack[], lang: Lang): string {
  const out: string[] = [];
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
      out.push(`    ${`${level.act}.${level.order}`.padEnd(6)}${level.id.padEnd(28)}${level.title[lang]}`);
    }
  }
  return out.join("\n");
}
