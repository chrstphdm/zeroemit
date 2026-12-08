#!/usr/bin/env node
/**
 * zeroemit: the local mode of Zero Emit (docs/05-mode-local.md).
 * Commands arrive one milestone 1 step at a time (docs/STATUS.md).
 */
import { parseArgs } from "node:util";
import { runChecks } from "./doctor.js";
import { detectLang, type Text } from "./i18n.js";
import { formatReport } from "./report.js";
import { readToolOutputs } from "./tools.js";

const COMMANDS = ["doctor", "help"] as const;
const PLANNED = ["init", "watch", "hint", "reset", "list"];

const USAGE: Text = {
  fr: `Usage : zeroemit <commande>

Commandes :
  doctor   vérifie Java, Nextflow, nf-test, Node et Docker
  help     affiche cette aide

Bientôt : ${PLANNED.join(", ")}.`,
  en: `Usage: zeroemit <command>

Commands:
  doctor   checks Java, Nextflow, nf-test, Node and Docker
  help     shows this help

Coming soon: ${PLANNED.join(", ")}.`,
};

function main(argv: string[]): number {
  const lang = detectLang(process.env);
  const { positionals } = parseArgs({ args: argv, allowPositionals: true, strict: true });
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
  const known = (COMMANDS as readonly string[]).includes(command) || PLANNED.includes(command);
  console.error(
    known
      ? lang === "fr" ? `zeroemit : la commande « ${command} » n'est pas encore disponible.` : `zeroemit: the '${command}' command is not available yet.`
      : lang === "fr" ? `zeroemit : commande inconnue « ${command} ».\n\n${USAGE.fr}` : `zeroemit: unknown command '${command}'.\n\n${USAGE.en}`,
  );
  return 2;
}

process.exitCode = main(process.argv.slice(2));
