/**
 * Class tokens (`Integer`, `List`...) for `instanceof`, `x in Integer` and
 * `filter(Integer)` (conformance case type-checks). Only the types whose
 * answer the simulator knows are listed; `String` is not, because a GString
 * is a String here and is not one in Groovy.
 */
import { Duration } from "./duration.js";
import { UnsupportedFeature } from "./errors.js";
import { MemoryUnit } from "./memory.js";
import { NfSet } from "./sets.js";
import { Bag, Decimal, NfPath, RuntimeObject, isMap, type Value } from "./values.js";

const REFUSED: Record<string, string> = {
  String: "the simulator cannot tell a String from a GString (\"${x}\"), which Groovy does",
  CharSequence: "the simulator cannot tell a String from a GString (\"${x}\"), which Groovy does",
  Long: "it has no Long integers",
  Double: "decimal numbers are BigDecimal here",
  Float: "decimal numbers are BigDecimal here",
};

const KNOWN = new Set(["Integer", "BigDecimal", "Number", "Boolean", "List", "Collection", "Iterable", "Set", "Map", "Object", "Path", "Duration", "MemoryUnit", ...Object.keys(REFUSED)]);

/** A class used as a value: the `Integer` of `filter(Integer)`. */
export class TypeToken extends RuntimeObject {
  constructor(readonly name: string) {
    super();
  }
  describe(): string {
    return "Class";
  }
  override text(): string {
    return `class java.lang.${this.name}`;
  }
}

export function isTypeName(name: string): boolean {
  return KNOWN.has(name);
}

/** `value instanceof type`; refuses a type whose answer would be a guess. */
export function instanceOf(value: Value, type: string): boolean {
  const why = REFUSED[type];
  if (why !== undefined) throw new UnsupportedFeature(`\`${type}\` as a type test (${why}; compare with \`Integer\`, \`List\`, \`Map\`... or test the value itself)`);
  if (!KNOWN.has(type)) throw new UnsupportedFeature(`The type \`${type}\` in a type test`);
  if (value === null) return false;
  if (value instanceof Bag && type !== "Object") throw new UnsupportedFeature(`\`${type}\` on the result of \`collect\` or \`groupTuple\``);
  switch (type) {
    case "Integer":
      return typeof value === "number";
    case "BigDecimal":
      return value instanceof Decimal;
    case "Number":
      return typeof value === "number" || value instanceof Decimal;
    case "Boolean":
      return typeof value === "boolean";
    case "List":
      return Array.isArray(value);
    case "Collection":
    case "Iterable":
      return Array.isArray(value) || value instanceof NfSet;
    case "Set":
      return value instanceof NfSet;
    case "Map":
      return isMap(value);
    case "Object":
      return true;
    case "Path":
      return value instanceof NfPath;
    case "Duration":
      return value instanceof Duration;
    default:
      return value instanceof MemoryUnit;
  }
}
