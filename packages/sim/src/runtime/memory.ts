/**
 * `nextflow.util.MemoryUnit`: `2.GB`, `'512 MB' as MemoryUnit`, arithmetic and
 * comparison, printed the way Nextflow prints it (conformance case memory).
 * A quantity is a whole number of bytes, kept in a JS number: what does not fit
 * (`EB`, `ZB`) is refused.
 */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Decimal, RuntimeObject, integer, typeName, type Value } from "./values.js";

const SIZES: Readonly<Record<string, number>> = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4, PB: 1024 ** 5 };
const SHORT: Readonly<Record<string, string>> = { K: "KB", M: "MB", G: "GB", T: "TB", P: "PB" };
const NAMES = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

export class MemoryUnit extends RuntimeObject {
  constructor(readonly bytes: number) {
    super();
    if (!Number.isSafeInteger(bytes)) throw new UnsupportedFeature("A memory quantity this large");
  }

  describe(): string {
    return "MemoryUnit";
  }

  /** The largest unit that holds at least one, with one decimal at most (rounded half to even, as `DecimalFormat` does). */
  override text(): string {
    if (this.bytes === 0) return "0";
    let k = 0;
    while (k < NAMES.length - 1 && this.bytes >= 1024 ** (k + 1)) k++;
    const scaled = BigInt(this.bytes) * 10n;
    const divisor = BigInt(1024 ** k);
    let tenths = scaled / divisor;
    const twice = (scaled % divisor) * 2n;
    if (twice > divisor || (twice === divisor && tenths % 2n === 1n)) tenths += 1n;
    const whole = tenths / 10n;
    const fraction = tenths % 10n;
    return `${whole}${fraction === 0n ? "" : `.${fraction}`} ${NAMES[k]}`;
  }

  override isFalsy(): boolean {
    return this.bytes === 0;
  }

  override equalTo(other: Value): boolean | null {
    if (other instanceof MemoryUnit) return this.bytes === other.bytes;
    if (typeof other === "number") return this.bytes === other;
    if (other instanceof Decimal) return this.bytes === truncated(other);
    if (typeof other === "string") throw new UnsupportedFeature("Comparing a MemoryUnit with a String: Nextflow reads the string as a size, which the simulator does not do here");
    return false;
  }
}

const sizeOf = (unit: string): number | undefined => (Object.hasOwn(SIZES, unit) ? SIZES[unit] : undefined);

/** `n.GB`…: a number with a unit suffix. Undefined when the name is not a unit. */
export function memorySuffix(value: number | Decimal, unit: string, at: Position): MemoryUnit | undefined {
  if (unit === "EB" || unit === "ZB") throw new UnsupportedFeature(`\`${unit}\`: a quantity this large does not fit the simulator's numbers`, at);
  const size = sizeOf(unit);
  if (size === undefined) return undefined;
  if (typeof value === "number") {
    if (value < 0) throw new UnsupportedFeature("A negative memory quantity: Nextflow refuses it", at);
    return new MemoryUnit(value * size);
  }
  if (unit === "B") throw new UnsupportedFeature("A decimal number of bytes: Nextflow fails on it", at);
  if (value.unscaled < 0n) throw new UnsupportedFeature("A negative memory quantity: Nextflow refuses it", at);
  const scaled = value.unscaled * BigInt(size);
  const divisor = 10n ** BigInt(value.scale);
  return new MemoryUnit(Number((scaled * 2n + divisor) / (divisor * 2n)));
}

/** `'512 MB' as MemoryUnit`: a number, optional spaces and an upper-case unit; a bare integer is a number of bytes. */
export function parseMemory(text: string, at: Position): MemoryUnit {
  const match = /^(\d+|\d*\.\d+|\d+\.)\s*(B|KB|MB|GB|TB|PB|K|M|G|T|P)?$/.exec(text);
  if (match === null) {
    if (/^\s*[\d.]*\s*(?:[bkmgtpez]b?)?\s*$/i.test(text)) throw new UnsupportedFeature(`\`${JSON.stringify(text)} as MemoryUnit\`: the simulator reads a number and an upper-case unit (B, KB, MB, GB, TB, PB)`, at);
    throw new ScriptError(`Not a valid FileSize value: '${text}'`, at);
  }
  const [, amount, short] = match;
  const unit = short === undefined ? undefined : (SHORT[short] ?? short);
  if (unit === undefined) {
    if (!/^\d+$/.test(amount!)) throw new UnsupportedFeature("A decimal number of bytes: Nextflow fails on it", at);
    return new MemoryUnit(Number(amount));
  }
  if (unit === "B" && !/^\d+$/.test(amount!)) throw new UnsupportedFeature("A decimal number of bytes: Nextflow fails on it", at);
  const [whole = "0", fraction = ""] = amount!.split(".");
  const numerator = BigInt(whole + fraction) * BigInt(SIZES[unit]!);
  const divisor = 10n ** BigInt(fraction.length);
  return new MemoryUnit(Number((numerator * 2n + divisor) / (divisor * 2n)));
}

const GETTERS: Readonly<Record<string, number>> = { Bytes: 1, Kilo: 1024, Mega: 1024 ** 2, Giga: 1024 ** 3 };

/** `toBytes()`, `getMega()` and the property `mega`, rounded down; the names are exact (probed: `toMega` as a property and `toMEGA()` fail). */
export function memoryGetter(memory: MemoryUnit, name: string, form: "call" | "property"): Value | undefined {
  const match = form === "call" ? /^(?:to|get)([A-Z][a-z]+)$/.exec(name) : /^([a-z]+)$/.exec(name);
  if (match === null) return undefined;
  const key = match[1]!;
  const unit = GETTERS[key.charAt(0).toUpperCase() + key.slice(1)];
  if (unit === undefined) return undefined;
  return integer(Math.floor(memory.bytes / unit));
}

/** A decimal compared with a MemoryUnit is truncated to a whole number of bytes (probed: `1.B == 1.9` is true). */
function truncated(value: Decimal): number {
  return Math.trunc(Number(value.toString()));
}

const COMPARISONS = new Set(["==", "!=", "<", "<=", ">", ">="]);

/** Nextflow stops the run on a comparison where a zero MemoryUnit stands on the left, or on the right of a number (probed: `0.B == 0`, `0 == 0.B`). */
export function zeroMemoryComparison(op: string, left: Value, right: Value, at: Position): void {
  if (!COMPARISONS.has(op) || left === null || right === null) return;
  const zeroLeft = left instanceof MemoryUnit && left.bytes === 0;
  const zeroRight = right instanceof MemoryUnit && right.bytes === 0 && (typeof left === "number" || left instanceof Decimal);
  if (zeroLeft || zeroRight) throw new UnsupportedFeature("Comparing a zero MemoryUnit: Nextflow stops the run with an error", at);
}

export function memoryBinary(op: string, left: MemoryUnit, right: Value, at: Position): Value | undefined {
  zeroMemoryComparison(op, left, right, at);
  if (op === "==" || op === "!=") {
    if (right !== null && !(right instanceof MemoryUnit) && typeof right !== "number" && !(right instanceof Decimal) && typeof right !== "string") {
      throw new UnsupportedFeature(`Comparing a MemoryUnit with a ${typeName(right)}: Nextflow stops the run with an error`, at);
    }
    return undefined;
  }
  const refuse = (): never => {
    throw new UnsupportedFeature(`The operator \`${op}\` on a MemoryUnit and a ${typeName(right)}`, at);
  };
  switch (op) {
    case "+":
    case "-": {
      if (!(right instanceof MemoryUnit)) return refuse();
      const bytes = op === "+" ? left.bytes + right.bytes : left.bytes - right.bytes;
      if (bytes < 0) throw new UnsupportedFeature("A negative memory quantity: Nextflow refuses it", at);
      return new MemoryUnit(bytes);
    }
    case "*":
    case "/": {
      const factor = typeof right === "number" ? right : right instanceof Decimal ? Number(right.toString()) : refuse();
      if (factor < 0) throw new UnsupportedFeature("A negative memory quantity: Nextflow refuses it", at);
      if (op === "*") return new MemoryUnit(Math.trunc(left.bytes * factor));
      if (factor === 0) throw new ScriptError("Division by zero", at);
      return new MemoryUnit(Math.floor(left.bytes / factor + 0.5));
    }
    case "<":
    case "<=":
    case ">":
    case ">=": {
      const other = right instanceof MemoryUnit ? right.bytes : typeof right === "number" ? right : right instanceof Decimal ? truncated(right) : refuse();
      return op === "<" ? left.bytes < other : op === "<=" ? left.bytes <= other : op === ">" ? left.bytes > other : left.bytes >= other;
    }
    case "<=>":
      if (!(right instanceof MemoryUnit)) return refuse();
      return Math.sign(left.bytes - right.bytes);
  }
  return undefined;
}

const METHOD_OPERATORS: Readonly<Record<string, string>> = { plus: "+", minus: "-", multiply: "*", div: "/" };

export function memoryMethod(memory: MemoryUnit, name: string, args: Value[], at: Position): Value | undefined {
  if (args.length === 0) {
    if (name === "toString") return memory.text();
    if (/^(to|get)/.test(name)) return memoryGetter(memory, name, "call");
    return undefined;
  }
  if (args.length !== 1) return undefined;
  const op = METHOD_OPERATORS[name];
  if (op !== undefined) return memoryBinary(op, memory, args[0]!, at);
  if (name === "compareTo") return memoryBinary("<=>", memory, args[0]!, at);
  if (name === "equals") return args[0] instanceof MemoryUnit ? memory.bytes === args[0].bytes : false;
  if (name === "toUnit") {
    const unit = args[0];
    if (typeof unit !== "string") throw new UnsupportedFeature("`toUnit` with an argument that is not a string", at);
    if (unit === "EB" || unit === "ZB") throw new UnsupportedFeature(`\`toUnit('${unit}')\`: a quantity this large does not fit the simulator's numbers`, at);
    const size = sizeOf(unit);
    if (size === undefined) throw new ScriptError(`Not a valid memory unit: ${unit}`, at);
    return integer(Math.floor(memory.bytes / size));
  }
  return undefined;
}
