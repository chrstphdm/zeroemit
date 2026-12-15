/** Indexing a list or a string with a range, `list[1..2]`, `text[-2..-1]` (conformance case ranges). */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { makeRange, type Range, type Value } from "./values.js";

export function indexRange(object: Value[] | string, key: Range, at: Position): Value {
  const n = object.length;
  // A negative bound counts from the end, for both ends.
  const from = key.from < 0 ? key.from + n : key.from;
  const to = key.to < 0 ? key.to + n : key.to;
  const indexes = makeRange(from, to, key.exclusive);
  if (indexes.length === 0) return typeof object === "string" ? "" : [];
  const numbers = [...indexes] as number[];
  const lo = Math.min(...numbers);
  const hi = Math.max(...numbers);
  if (lo < 0 || hi >= n) {
    if (key.exclusive) throw new UnsupportedFeature("A range with `..<` that goes out of the list or the string", at);
    if (typeof object === "string") throw new ScriptError(`Range [${lo}, ${hi + 1}) out of bounds for length ${n}`, at);
    if (lo < 0 && hi >= n) throw new UnsupportedFeature("A range that goes out of the list at both ends", at);
    throw new ScriptError(lo < 0 ? `fromIndex = ${lo}` : `toIndex = ${hi + 1}`, at);
  }
  if (typeof object === "string") return numbers.map((i) => object[i]!).join("");
  return numbers.map((i) => object[i]!);
}
