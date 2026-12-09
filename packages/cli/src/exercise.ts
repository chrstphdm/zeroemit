/**
 * An exercise on disk: the files of a local level (levelFiles), the
 * `station` command in bin/ (Nextflow puts bin/ on the PATH of tasks) unless
 * the level takes it from the stations image (ADR 0013), and a README with
 * the story and the goal.
 */
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Level } from "@zeroemit/levels";
import { writeLevelFiles } from "@zeroemit/levels/node";
import type { Lang } from "./i18n.js";

/** True when the tasks of the level take `station` from the stations image (ADR 0013). */
export function needsImage(level: Level): boolean {
  return level.environment?.station === "container";
}

/** Folder of an exercise inside the workspace: `<pack>/<act>-<order>-<id>`, e.g. `zeroemit/06-01-first-real-run`. */
export function exerciseDir(packId: string, level: Level): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${packId}/${two(level.act)}-${two(level.order)}-${level.id}`;
}

/** The compiled station command, from the @zeroemit/stations package. */
export function stationsDist(): string {
  return dirname(fileURLToPath(import.meta.resolve("@zeroemit/stations")));
}

/**
 * bin/station: a shell launcher and the compiled JS of the command in
 * bin/.station/ (ES modules, hence its package.json). Needs Node on the PATH.
 */
export async function writeStationCommand(dir: string): Promise<string[]> {
  const bin = join(dir, "bin");
  const target = join(bin, ".station");
  await mkdir(target, { recursive: true });
  const source = stationsDist();
  for (const file of (await readdir(source)).filter((f) => f.endsWith(".js"))) await copyFile(join(source, file), join(target, file));
  await writeFile(join(target, "package.json"), '{ "type": "module" }\n');
  await writeFile(join(bin, "station"), '#!/bin/sh\nexec node "$(dirname "$0")/.station/main.js" "$@"\n', { mode: 0o755 });
  return ["bin/station"];
}

export function readme(level: Level, lang: Lang): string {
  const fr = lang === "fr";
  const files = (typeof level.starter === "string" ? ["main.nf"] : Object.keys(level.starter)).map((f) => `\`${f}\``);
  const colon = fr ? " :" : ":";
  const semi = fr ? " ;" : ";";
  const edit = files.length === 1 ? files[0] : `${files.slice(0, -1).join(", ")} ${fr ? "et" : "and"} ${files.at(-1)}`;
  return `# ${level.title[lang]}

${level.story[lang].trim()}

**${fr ? "Objectif" : "Goal"}**${colon} ${level.goal[lang].trim()}

${fr ? "Modifie" : "Edit"} ${edit}, ${fr ? "puis" : "then"}${colon}

- \`zeroemit watch\`${colon} ${fr ? "lance le lint, le pipeline et les tests à chaque sauvegarde" : "runs the lint, the pipeline and the tests on every save"}${semi}
- \`zeroemit hint\`${colon} ${fr ? "affiche l'indice suivant" : "shows the next hint"}${semi}
- \`zeroemit reset\`${colon} ${fr ? "remet le code de départ" : "restores the starting code"}.

${fr ? "Les tests de l'exercice sont dans" : "The exercise's tests are in"} \`tests/\`.
`;
}

/** Writes the exercise (starting code), its station command and its README. Returns the files written. */
export async function writeExercise(level: Level, dir: string, lang: Lang, code: "starter" | "solution" = "starter"): Promise<string[]> {
  const written = await writeLevelFiles(level, code, dir);
  // In the image's tasks, a bin/station would hide the image's own command.
  if (!needsImage(level)) written.push(...(await writeStationCommand(dir)));
  await writeFile(join(dir, "README.md"), readme(level, lang));
  written.push("README.md");
  return written;
}
