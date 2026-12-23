#!/usr/bin/env node
/**
 * zeroemit: the local mode of Zero Emit (docs/05-mode-local.md).
 * Commands arrive one milestone 1 step at a time (docs/STATUS.md).
 */
import { parseArgs } from "node:util";
import { runChecks } from "./doctor.js";
import { detectLang, type Text } from "./i18n.js";
import { hint, init, listInput, reset, sync, watch, type Output } from "./commands.js";
import { realTools } from "./runners.js";
import { formatList } from "./list.js";
import { formatReport } from "./report.js";
import { readToolOutputs } from "./tools.js";


const USAGE: Text = {
  fr: `Usage : zeroemit [--pack <dossier>]... <commande>

Commandes :
  init [dossier]  crée le dossier d'exercices (par défaut zeroemit-exercises)
  sync            ajoute les nouveaux exercices des packs déjà choisis
  watch [--once]  lint, pipeline et tests de l'exercice à chaque sauvegarde
  list            liste les exercices, par pack et par acte, avec ta progression
  hint            affiche l'indice suivant de l'exercice en cours
  reset           remet le code de départ de l'exercice en cours
  doctor          vérifie Java, Nextflow, nf-test, Node et Apptainer
  help            affiche cette aide

Options :
  --pack <dossier>   ajoute un pack de niveaux (un dossier avec pack.yaml) ; répétable
`,
  en: `Usage: zeroemit [--pack <dir>]... <command>

Commands:
  init [dir]  creates the exercise folder (zeroemit-exercises by default)
  sync        adds new exercises from the selected packs
  watch [--once]  lint, pipeline and tests of the exercise on every save
  list        lists the exercises, by pack and act, with your progress
  hint        shows the next hint of the current exercise
  reset       restores the starting code of the current exercise
  doctor      checks Java, Nextflow, nf-test, Node and Apptainer
  help        shows this help

Options:
  --pack <dir>   adds a level pack (a directory with pack.yaml); repeatable
`,
};

async function main(argv: string[]): Promise<number> {
  const lang = detectLang(process.env);
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { pack: { type: "string", multiple: true }, once: { type: "boolean" } } });
  } catch (error) {
    console.error(`zeroemit: ${(error as Error).message}\n\n${USAGE[lang]}`);
    return 2;
  }
  const { positionals, values } = parsed;
  const command = positionals[0] ?? "help";
  if (command === "help") {
    console.log(USAGE[lang]);
    return 0;
  }
  if (command === "doctor") {
    const results = runChecks(readToolOutputs());
    console.log(formatReport(results, lang));
    return results.some((r) => r.status === "fail") ? 1 : 0;
  }
  const cwd = process.cwd();
  if (command === "list") {
    const { input, errors } = await listInput(cwd, values.pack ?? []);
    if (errors.length > 0) {
      console.error(errors.join("\n"));
      return 1;
    }
    console.log(formatList(input.packs, lang, input.state));
    return 0;
  }
  if (command === "init") return print(await init(cwd, positionals[1], values.pack ?? [], lang));
  if (command === "sync") {
    if (positionals.length !== 1 || values.pack || values.once) {
      console.error(lang === "fr" ? "Lance « zeroemit sync » sans argument." : "Run 'zeroemit sync' without arguments.");
      return 2;
    }
    return print(await sync(cwd, lang));
  }
  if (command === "hint") return print(await hint(cwd, lang));
  if (command === "reset") return print(await reset(cwd, lang));
  if (command === "watch") return print(await watch(cwd, lang, values.once === true, realTools, (lines) => console.log(lines.join("\n"))));
  console.error(
    lang === "fr" ? `zeroemit : commande inconnue « ${command} ».\n\n${USAGE.fr}` : `zeroemit: unknown command '${command}'.\n\n${USAGE.en}`,
  );
  return 2;
}

function print(output: Output): number {
  if (output.out.length > 0) console.log(output.out.join("\n"));
  if (output.err.length > 0) console.error(output.err.join("\n"));
  return output.code;
}

process.exitCode = await main(process.argv.slice(2));
