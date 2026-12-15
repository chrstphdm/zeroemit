/**
 * `nextflow.util.Duration`: `1.h`, `'1day 6hours' as Duration`, arithmetic and
 * comparison, printed the way Nextflow prints it (conformance case duration).
 * A duration is a whole number of milliseconds and never negative; what
 * Nextflow rejects with an error (a negative duration, a division by zero)
 * is refused or raised here the same way.
 */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Decimal, RuntimeObject, integer, typeName, type Value } from "./values.js";

const UNITS: Readonly<Record<string, number>> = {
  ms: 1, milli: 1, millis: 1,
  s: 1000, sec: 1000, second: 1000, seconds: 1000,
  m: 60000, min: 60000, minute: 60000, minutes: 60000,
  h: 3600000, hour: 3600000, hours: 3600000,
  d: 86400000, day: 86400000, days: 86400000,
};

const SAFE = Number.MAX_SAFE_INTEGER;

export class Duration extends RuntimeObject {
  constructor(readonly ms: number) {
    super();
    if (!Number.isSafeInteger(ms) || ms > SAFE) throw new UnsupportedFeature("A duration this long");
  }

  describe(): string {
    return "Duration";
  }

  /** `Duration.toString`: below a minute, seconds with one decimal; beyond, whole seconds split into days, hours, minutes and seconds. */
  override text(): string {
    const ms = this.ms;
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) {
      const tenths = Math.floor(ms / 100 + 0.5);
      const text = (tenths / 10).toFixed(1);
      return `${text.endsWith(".0") ? text.slice(0, -2) : text}s`;
    }
    let seconds = Math.floor(ms / 1000 + 0.5);
    const parts: string[] = [];
    for (const [size, unit] of [[86400, "d"], [3600, "h"], [60, "m"], [1, "s"]] as const) {
      const n = Math.floor(seconds / size);
      seconds -= n * size;
      if (n > 0) parts.push(`${n}${unit}`);
    }
    return parts.join(" ");
  }

  override isFalsy(): boolean {
    return this.ms === 0;
  }

  override equalTo(other: Value): boolean | null {
    if (other instanceof Duration) return this.ms === other.ms;
    if (typeof other === "number") return this.ms === other;
    if (other instanceof Decimal) return this.ms === truncated(other);
    if (typeof other === "string") throw new UnsupportedFeature("Comparing a Duration with a String: Nextflow reads the string as a duration, which the simulator does not do here");
    return false;
  }
}

/** `n.h`, `n.min`, `n.ms`…: a number with a unit suffix. Undefined when the name is not a unit. */
export function durationSuffix(value: number | Decimal, unit: string, at: Position): Duration | undefined {
  const size = UNITS[unit];
  if (size === undefined) return undefined;
  if (typeof value === "number") {
    if (value < 0) throw new ScriptError(`Duration unit cannot be a negative number. Expression: (duration >= 0). Values: duration = ${value * size}`, at);
    return new Duration(value * size);
  }
  if (value.unscaled < 0n) throw new UnsupportedFeature("A negative decimal with a duration unit", at);
  // Exact, rounded half up to the millisecond.
  const scaled = value.unscaled * BigInt(size);
  const divisor = 10n ** BigInt(value.scale);
  return new Duration(Number((scaled * 2n + divisor) / (divisor * 2n)));
}

/** `'1day 6hours 3minutes' as Duration`: a list of `number unit` parts, lower case, added up. */
export function parseDuration(text: string, at: Position): Duration {
  const part = /(\d+(?:\.\d+)?)[ \t\n\r\f\v]*(millis|milli|ms|seconds|second|sec|s|minutes|minute|min|m|hours|hour|h|days|day|d)/y;
  let total = 0;
  let index = 0;
  let any = false;
  while (index < text.length) {
    part.lastIndex = index;
    const match = part.exec(text);
    if (match === null) break;
    total += Math.round(Number(match[1]) * UNITS[match[2]!]!);
    index = part.lastIndex;
    any = true;
    while (index < text.length && " \t\n\r\f\v".includes(text[index]!)) index++;
  }
  if (!any || index < text.length) throw new ScriptError(`Not a valid duration value: ${text}`, at);
  return new Duration(total);
}

const GETTERS: Readonly<Record<string, number>> = { Millis: 1, Seconds: 1000, Minutes: 60000, Hours: 3600000, Days: 86400000 };

/**
 * The conversions, rounded down: the calls `toHours()` and `getHours()`, and the
 * property `hours`. The names are exact (probed: `toseconds()` and the property
 * `toHours` fail in Nextflow).
 */
export function durationGetter(duration: Duration, name: string, form: "call" | "property"): Value | undefined {
  const match = form === "call" ? /^(?:to|get)([A-Z][a-z]+)$/.exec(name) : /^([a-z]+)$/.exec(name);
  if (match === null) return undefined;
  const key = match[1]!;
  const unit = GETTERS[key.charAt(0).toUpperCase() + key.slice(1)];
  if (unit === undefined) return undefined;
  return integer(Math.floor(duration.ms / unit));
}

/** A decimal compared with a Duration is truncated to a whole number of milliseconds (probed: `1.s == 1000.5` is true). */
function truncated(value: Decimal): number {
  return Math.trunc(Number(value.toString()));
}

const COMPARISONS = new Set(["==", "!=", "<", "<=", ">", ">="]);

/** Nextflow stops the run on a comparison where a zero Duration stands on the left, or on the right of a number (probed: `0.s == 0`, `0 == 0.s`). */
export function zeroDurationComparison(op: string, left: Value, right: Value, at: Position): void {
  if (!COMPARISONS.has(op) || left === null || right === null) return;
  const zeroLeft = left instanceof Duration && left.ms === 0;
  const zeroRight = right instanceof Duration && right.ms === 0 && (typeof left === "number" || left instanceof Decimal);
  if (zeroLeft || zeroRight) throw new UnsupportedFeature("Comparing a zero Duration: Nextflow stops the run with an error", at);
}

export function durationBinary(op: string, left: Duration, right: Value, at: Position): Value | undefined {
  zeroDurationComparison(op, left, right, at);
  if (op === "==" || op === "!=") {
    if (right !== null && !(right instanceof Duration) && typeof right !== "number" && !(right instanceof Decimal) && typeof right !== "string") {
      throw new UnsupportedFeature(`Comparing a Duration with a ${typeName(right)}: Nextflow stops the run with an error`, at);
    }
    return undefined;
  }
  const refuse = (): never => {
    throw new UnsupportedFeature(`The operator \`${op}\` on a Duration and a ${typeName(right)}`, at);
  };
  switch (op) {
    case "+":
    case "-": {
      if (!(right instanceof Duration)) return refuse();
      const ms = op === "+" ? left.ms + right.ms : left.ms - right.ms;
      if (ms < 0) throw new UnsupportedFeature("A negative duration: Nextflow stops the run with an error", at);
      return new Duration(ms);
    }
    case "*":
    case "/": {
      const factor = typeof right === "number" ? right : right instanceof Decimal ? Number(right.toString()) : refuse();
      if (factor < 0) throw new UnsupportedFeature("A negative duration: Nextflow stops the run with an error", at);
      if (op === "*") return new Duration(Math.trunc(left.ms * factor));
      if (factor === 0) throw new ScriptError("Division by zero", at);
      return new Duration(Math.floor(left.ms / factor + 0.5));
    }
    case "<":
    case "<=":
    case ">":
    case ">=": {
      const other = right instanceof Duration ? right.ms : typeof right === "number" ? right : right instanceof Decimal ? truncated(right) : refuse();
      return op === "<" ? left.ms < other : op === "<=" ? left.ms <= other : op === ">" ? left.ms > other : left.ms >= other;
    }
    case "<=>":
      if (!(right instanceof Duration)) return refuse();
      return Math.sign(left.ms - right.ms);
  }
  return undefined;
}

const METHOD_OPERATORS: Readonly<Record<string, string>> = { plus: "+", minus: "-", multiply: "*", div: "/" };

/** Methods of a Duration: the conversions, `plus`, `minus`, `multiply`, `div`, `compareTo`, `equals`, `toString`. */
export function durationMethod(duration: Duration, name: string, args: Value[], at: Position): Value | undefined {
  if (args.length === 0) {
    if (name === "toString") return duration.text();
    if (/^(to|get)/.test(name)) return durationGetter(duration, name, "call");
    return undefined;
  }
  if (args.length !== 1) return undefined;
  const op = METHOD_OPERATORS[name];
  if (op !== undefined) return durationBinary(op, duration, args[0]!, at);
  if (name === "compareTo") return durationBinary("<=>", duration, args[0]!, at);
  if (name === "equals") return args[0] instanceof Duration ? duration.ms === args[0].ms : false;
  return undefined;
}
