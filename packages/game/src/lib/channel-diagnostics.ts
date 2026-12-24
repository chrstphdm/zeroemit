import type { RunError } from "@zeroemit/sim";
import { t, type Lang } from "./i18n.js";

// Suggest only simulated forms. Keep documented but unsimulated names on
// the ordinary unsupported path (see docs/04-simulateur.md).
const factories = ["empty", "fromFilePairs", "fromList", "fromPath", "of", "value"];
const operators = [
  "branch", "buffer", "collate", "collect", "combine", "concat", "count", "distinct", "filter",
  "first", "flatMap", "flatten", "groupTuple", "ifEmpty", "join", "last", "map", "max", "merge",
  "min", "mix", "multiMap", "randomSample", "reduce", "set", "splitCsv", "splitText", "subscribe",
  "sum", "take", "tap", "toList", "toSortedList", "transpose", "unique", "until", "view",
];
const knownFactories = new Set([...factories, "fromLineage", "fromSRA", "topic", "watchPath"]);
const knownOperators = new Set([
  ...operators, "collectFile", "countFasta", "countFastq", "countLines", "cross", "dump",
  "splitFasta", "splitFastq", "splitJson", "toInteger",
]);

/** The simulator uses the same refusal for an unknown name and a real feature
 * outside its scope. Don't infer anything about options or arguments. */
export function channelDiagnostic(error: RunError): string | null {
  if (error.kind !== "unsupported") return null;
  const feature = error.message.split(" is not supported by the simulator")[0]!;
  const property = /^The property `(\w+)` of a channel( namespace)?$/.exec(feature);
  const factory = /^`channel\.(\w+)`$/.exec(feature)?.[1] ?? (property?.[2] ? property[1] : undefined);
  const operator = /^Operator `(\w+)`(?: on a value channel \(not checked against Nextflow yet\))?$/.exec(feature)?.[1] ?? property?.[1];
  if (factory) return knownFactories.has(factory) ? null : `Unrecognized name \`channel.${factory}\``;
  if (operator && !knownOperators.has(operator)) return `Unrecognized name \`${operator}\``;
  return null;
}

// A case difference, one insertion, deletion, substitution or adjacent swap.
function closeSpelling(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  if (a.length !== b.length) return a.length > b.length
    ? a.slice(i + 1) === b.slice(i)
    : b.slice(i + 1) === a.slice(i);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

export function channelHint(error: RunError, lang: Lang): string | null {
  const match = /^Unrecognized name `(channel\.)?(\w+)`$/.exec(error.message);
  if (!match || error.kind !== "unsupported") return null;
  const prefix = match[1] ?? "";
  const word = match[2]!.toLowerCase();
  const candidates = prefix ? factories : operators;
  const exact = candidates.find(name => word === name.toLowerCase());
  const names = exact ? [exact] : candidates.filter(name => closeSpelling(word, name.toLowerCase()));
  return names.length === 1
    ? t(lang, "channelSpelling", { name: prefix + names[0] })
    : t(lang, "channelUnknown");
}
