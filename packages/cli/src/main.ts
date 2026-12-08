#!/usr/bin/env node
/**
 * zeroemit: the local mode of Zero Emit (docs/05-mode-local.md).
 * Commands arrive one milestone 1 step at a time (docs/STATUS.md).
 */
import { parseArgs } from "node:util";
import { runChecks } from "./doctor.js";
import { detectLang, type Text } from "./i18n.js";
import { formatList } from "./list.js";
import { loadPacks } from "./packs.js";
import { formatReport } from "./report.js";
import { readToolOutputs } from "./tools.js";

const COMMANDS = ["doctor", "list", "help"] as const;
const PLANNED = ["init", "watch", "hint", "reset"];

const USAGE: Text = {
  fr: `Usage : zeroemit [--pack <dossier>]... <commande>

Commandes :
  doctor   vérifie Java, Nextflow, nf-test, Node et Docker
  list     liste les exercices, par pack et par acte
  help     affiche cette aide

Options :
  --pack <dossier>   ajoute un pack de niveaux (un dossier avec pack.yaml) ; répétable

Bientôt : ${PLANNED.join(", ")}.`,
  en: `Usage: zeroemit [--pack <dir>]... <command>

Commands:
  doctor   checks Java, Nextflow, nf-test, Node and Docker
  list     lists the exercises, by pack and act
  help     shows this help

Options:
  --pack <dir>   adds a level pack (a directory with pack.yaml); repeatable

Coming soon: ${PLANNED.join(", ")}.`,
};

async function main(argv: string[]): Promise<number> {
  const lang = detectLang(process.env);
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { pack: { type: "string", multiple: true } } });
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
  if (command === "list") {
    const { packs, errors } = await loadPacks(values.pack ?? []);
    if (errors.length > 0) {
      console.error(errors.join("\n"));
      return 1;
    }
    console.log(formatList(packs, lang));
    return 0;
  }
  const known = (COMMANDS as readonly string[]).includes(command) || PLANNED.includes(command);
  console.error(
    known
      ? lang === "fr" ? `zeroemit : la commande « ${command} » n'est pas encore disponible.` : `zeroemit: the '${command}' command is not available yet.`
      : lang === "fr" ? `zeroemit : commande inconnue « ${command} ».\n\n${USAGE.fr}` : `zeroemit: unknown command '${command}'.\n\n${USAGE.en}`,
  );
  return 2;
}

process.exitCode = await main(process.argv.slice(2));
