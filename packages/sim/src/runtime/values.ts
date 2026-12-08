/**
 * Runtime values of the simulator and the Groovy behaviours they need:
 * `toString`, truth, equality. Only the behaviours recorded in
 * conformance/cases/ are implemented; anything else is refused.
 *
 * Mapping: Groovy String, Integer, Boolean and null are JS primitives
 * (decimals are refused), List is a JS array, LinkedHashMap is a JS Map with
 * primitive keys, Path is `NfPath`, Closure is `Closure`.
 */
import { UnsupportedFeature } from "./errors.js";

export type MapKey = string | number | boolean;
export type GMap = Map<MapKey, Value>;

export type Value = null | string | number | boolean | Value[] | GMap | NfPath | Closure | RuntimeObject;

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

/** Other runtime objects (channels, the `channel` namespace): no Groovy value semantics. */
export abstract class RuntimeObject {
  abstract describe(): string;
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

/** Groovy's `toString()` (via `InvokerHelper`), as printed by `println` and `view`. */
export function format(value: Value): string {
  if (value === null) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return `[${value.map(format).join(", ")}]`;
  if (isMap(value)) {
    if (value.size === 0) return "[:]";
    return `[${[...value].map(([k, v]) => `${format(k)}:${format(v)}`).join(", ")}]`;
  }
  if (value instanceof NfPath) return value.path;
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
