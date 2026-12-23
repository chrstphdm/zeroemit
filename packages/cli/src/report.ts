/** Text report of `zeroemit doctor`. */
import { CODESPACES, type CheckResult } from "./doctor.js";
import type { Lang } from "./i18n.js";

export function formatReport(results: CheckResult[], lang: Lang): string {
  const lines = results.map((r) => {
    const mark = r.status === "ok" ? "ok  " : r.status === "warn" ? "warn" : "FAIL";
    const line = `  ${mark}  ${r.tool.padEnd(Math.max(9, r.tool.length + 1))}${r.found}`;
    return r.fix === null ? line : `${line}\n        ${r.fix[lang]}`;
  });
  const failed = results.filter((r) => r.status === "fail").length;
  const summary =
    failed === 0 && results.some(r => r.status === "warn")
      ? lang === "fr" ? "Consulte les avertissements avant de commencer." : "Check the warnings before starting."
    : failed === 0
      ? lang === "fr" ? "Tout est prêt pour le mode local." : "Everything is ready for the local mode."
      : `${lang === "fr" ? `${failed} outil(s) à installer ou corriger.` : `${failed} tool(s) to install or fix.`}\n${CODESPACES[lang]}`;
  return `Zero Emit doctor\n${lines.join("\n")}\n${summary}`;
}
