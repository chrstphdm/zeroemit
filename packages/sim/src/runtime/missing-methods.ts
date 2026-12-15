/**
 * Methods a beginner guesses that do not exist in Groovy: Nextflow stops with
 * `Missing process or function name(args)` (conformance case missing-methods, probed
 * with 26.10.7). The simulator stops the same way, followed by a sentence that says
 * what to write instead. Only the methods that were probed are listed: for any other
 * method the simulator cannot tell a missing method from one it does not play yet.
 */
import { ScriptError } from "./errors.js";
import { Closure, format, typeName, type Value } from "./values.js";
import type { Position } from "../ast/nodes.js";

const INTEGER = "an Integer has no";
const MISSING: Record<string, Record<string, string>> = {
  Integer: {
    max: `${INTEGER} \`max\`: compare the two numbers with \`a > b ? a : b\``,
    min: `${INTEGER} \`min\`: compare the two numbers with \`a < b ? a : b\``,
    pow: `${INTEGER} \`pow\`: multiply, or use \`**\` as in \`2 ** 3\``,
    sqrt: `${INTEGER} \`sqrt\``,
    ceil: `${INTEGER} \`ceil\`: it is already a whole number`,
    floor: `${INTEGER} \`floor\`: it is already a whole number`,
    round: `${INTEGER} \`round\`: it is already a whole number`,
  },
  BigDecimal: {
    ceil: "a decimal number has no `ceil`",
    floor: "a decimal number has no `floor`",
  },
  List: {
    length: "a list has no `length()`: use `size()`",
    sumBy: "a list has no `sumBy`: use `sum { ... }`",
    append: "a list has no `append`: use `add(x)` or `<<`",
  },
  Map: {
    sum: "a Map has no `sum`: sum its values with `values().sum()` or `collect { k, v -> v }.sum()`",
    sumBy: "a Map has no `sumBy`: sum its values with `values().sum()`",
    length: "a Map has no `length()`: use `size()`",
  },
  String: {
    upper: "a String has no `upper`: use `toUpperCase()`",
    lower: "a String has no `lower`: use `toLowerCase()`",
    toUpper: "a String has no `toUpper`: use `toUpperCase()`",
    substr: "a String has no `substr`: use `substring(from, to)`",
    splitBy: "a String has no `splitBy`: use `split(',')`",
  },
};

/** Throws the error of Nextflow when `name` is a method known to be missing on `object`. */
export function checkMissingMethod(object: Value, name: string, args: Value[], at: Position): void {
  const table = MISSING[typeName(object)];
  // Own entries only: `toString` and its kin are inherited from every JavaScript object.
  if (table === undefined || !Object.hasOwn(table, name)) return;
  const hint = table[name]!;
  const shown = args.length === 0 ? "" : `[${args.map((a) => (a instanceof Closure ? "a closure" : format(a))).join(", ")}]`;
  throw new ScriptError(`Missing process or function ${name}(${shown}) -- ${hint}`, at);
}
