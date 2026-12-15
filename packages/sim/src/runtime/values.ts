/**
 * Runtime values of the simulator and the Groovy behaviours they need:
 * `toString`, truth, equality. Only the behaviours recorded in
 * conformance/cases/ are implemented; anything else is refused.
 *
 * Mapping: Groovy String, Integer, Boolean and null are JS primitives
 * (decimals are refused), List is a JS array, LinkedHashMap is a JS Map with
 * primitive keys, Path is `NfPath`, Closure is `Closure`. Nextflow's
 * ArrayBag (what `collect` and `groupTuple` make) is `Bag`, a JS array.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";

export type MapKey = string | number | boolean;
export type GMap = Map<MapKey, Value>;

export type Value = null | string | number | boolean | Value[] | GMap | NfPath | Closure | RuntimeObject | JsonSlurper;

/** A file path, absolute in the virtual file system. */
export class NfPath {
  constructor(readonly path: string) {}

  get name(): string {
    return this.path.slice(this.path.lastIndexOf("/") + 1);
  }
}

/** A closure: parameters are bound by the interpreter. */
export class Closure {
  constructor(
    readonly paramCount: number,
    readonly invoke: (args: Value[]) => Value,
  ) {}
}

/**
 * Nextflow's ArrayBag: a List in every way (equality, methods, `"${...}"`),
 * except that its own `toString` is Groovy's `inspect`, which `view` prints
 * for a bag at the top level (conformance case collect-display). Methods that
 * make a new list (`collect`, `slice`) return a plain List, as in Groovy.
 */
export class Bag extends Array<Value> {
  static override get [Symbol.species](): ArrayConstructor {
    return Array;
  }
}

export function toBag(items: readonly Value[]): Bag {
  const bag = new Bag();
  bag.push(...items);
  return bag;
}

/**
 * An integer range, `1..3` or `1..<3` (Groovy IntRange). It is a list for
 * every method, and prints as `1..3` (conformance case ranges).
 */
export class Range extends Array<Value> {
  static override get [Symbol.species](): ArrayConstructor {
    return Array;
  }

  from = 0;
  to = 0;
  exclusive = false;

  get text(): string {
    return `${this.from}..${this.exclusive ? "<" : ""}${this.to}`;
  }
}

/** The most elements a range may have in the simulator. */
export const RANGE_LIMIT = 100_000;

export function makeRange(from: number, to: number, exclusive: boolean): Range {
  const range = new Range();
  range.from = from;
  range.to = to;
  range.exclusive = exclusive;
  const step = from <= to ? 1 : -1;
  const last = exclusive ? to - step : to;
  if (exclusive && from === to) return range;
  if (Math.abs(last - from) >= RANGE_LIMIT) throw new UnsupportedFeature(`A range of more than ${RANGE_LIMIT} numbers`);
  for (let i = from; step > 0 ? i <= last : i >= last; i += step) range.push(i);
  return range;
}

/** `groovy.json.JsonSlurper`, the only class `new` may build: `parseText` reads a JSON text. */
export class JsonSlurper {
  describe(): string {
    return "JsonSlurper";
  }
}

/** Other runtime objects (channels, the `channel` namespace): no Groovy value semantics. */
export abstract class RuntimeObject {
  abstract describe(): string;
}

/** The exception a `catch` variable holds: `e.message`. */
export class ErrorValue extends RuntimeObject {
  constructor(
    readonly message: string,
    readonly exception: string | null,
  ) {
    super();
  }

  describe(): string {
    return "Exception";
  }
}

export function isMap(value: Value): value is GMap {
  return value instanceof Map;
}

export function typeName(value: Value): string {
  if (value === null) return "null";
  if (typeof value === "string") return "String";
  if (typeof value === "number") return "Integer";
  if (typeof value === "boolean") return "Boolean";
  if (Array.isArray(value)) return "List";
  if (isMap(value)) return "Map";
  if (value instanceof NfPath) return "Path";
  if (value instanceof Closure) return "Closure";
  return value.describe();
}

/** What `view` prints for a value: its `toString`, which is `inspect` for a bag. */
export function formatView(value: Value): string {
  return value instanceof Bag ? inspect(value) : format(value);
}

/** Groovy's `InvokerHelper.inspect`: strings quoted, at every depth. */
export function inspect(value: Value): string {
  if (typeof value === "string") return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  if (Array.isArray(value)) return `[${value.map(inspect).join(", ")}]`;
  if (isMap(value)) {
    if (value.size === 0) return "[:]";
    return `[${[...value].map(([k, v]) => `${inspect(k)}:${inspect(v)}`).join(", ")}]`;
  }
  return format(value);
}

/**
 * `JsonSlurper.parseText`: objects become maps in the order of the text,
 * arrays lists. Decimal and long numbers are refused (Groovy would give a
 * BigDecimal or a Long), and so are numeric keys, which a JS object would
 * reorder.
 */
export function parseJson(text: string): Value {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new ScriptError(`groovy.json.JsonException: ${error instanceof Error ? error.message : String(error)}`);
  }
  const convert = (node: unknown): Value => {
    if (node === null || typeof node === "string" || typeof node === "boolean") return node;
    if (typeof node === "number") {
      if (!Number.isInteger(node)) throw new UnsupportedFeature("A decimal number in a JSON text");
      return integer(node);
    }
    if (Array.isArray(node)) return node.map(convert);
    const map: GMap = new Map();
    for (const [key, item] of Object.entries(node as Record<string, unknown>)) {
      if (/^\d+$/.test(key)) throw new UnsupportedFeature(`The numeric JSON key '${key}'`);
      map.set(key, convert(item));
    }
    return map;
  };
  return convert(data);
}

/** Groovy's `toString()` (via `InvokerHelper`), as printed by `println` and `view`. */
export function format(value: Value): string {
  if (value === null) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value instanceof Range) return value.text;
  if (Array.isArray(value)) return `[${value.map(format).join(", ")}]`;
  if (isMap(value)) {
    if (value.size === 0) return "[:]";
    return `[${[...value].map(([k, v]) => `${format(k)}:${format(v)}`).join(", ")}]`;
  }
  if (value instanceof NfPath) return value.path;
  if (value instanceof ErrorValue) {
    if (value.exception === null) throw new UnsupportedFeature("Printing an exception whose class the simulator does not know");
    return `${value.exception}: ${value.message}`;
  }
  throw new UnsupportedFeature(`Printing a ${typeName(value)}`);
}

/** Groovy truth (`DefaultTypeTransformation.castToBoolean`). */
export function truth(value: Value): boolean {
  if (value === null) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") return value !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (isMap(value)) return value.size > 0;
  return true;
}

/** Groovy `==` on the supported values. */
export function equals(a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => equals(x, b[i]!));
  if (isMap(a)) {
    if (!isMap(b) || a.size !== b.size) return false;
    for (const [k, v] of a) if (!b.has(k) || !equals(v, b.get(k)!)) return false;
    return true;
  }
  if (a instanceof NfPath) return b instanceof NfPath && a.path === b.path;
  return a === b;
}

/** A string that is equal for two values iff `equals` holds: a hash key for `join`. */
export function hashKey(value: Value): string {
  if (value === null) return "n";
  if (typeof value === "string") return `s${JSON.stringify(value)}`;
  if (typeof value === "number") return `i${value}`;
  if (typeof value === "boolean") return `b${value}`;
  if (Array.isArray(value)) return `[${value.map(hashKey).join(",")}]`;
  if (isMap(value)) {
    const entries = [...value].map(([k, v]) => `${hashKey(k)}:${hashKey(v)}`).sort();
    return `{${entries.join(",")}}`;
  }
  if (value instanceof NfPath) return `p${JSON.stringify(value.path)}`;
  throw new UnsupportedFeature(`Using a ${typeName(value)} as a key`);
}

/** Checks that an integer result stays a Java Integer. */
export function integer(n: number): number {
  if (!Number.isInteger(n) || n > 2147483647 || n < -2147483648) {
    throw new UnsupportedFeature("A number outside the Integer range");
  }
  return n;
}
