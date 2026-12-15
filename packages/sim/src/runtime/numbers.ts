/**
 * Numbers beyond the Java Integer: Groovy's BigDecimal, which is what `1.5` is
 * and what `/` makes of two integers. Scale rules, rounding and printing follow
 * `java.math.BigDecimal` and Groovy's `BigDecimalMath`; every behaviour is
 * recorded in conformance/cases/numbers*. What is not (doubles, Longs, negative
 * exponents) is refused.
 */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Decimal, integer, typeName, type Value } from "./values.js";

export type Num = number | Decimal;

export function isNum(value: Value): value is Num {
  return typeof value === "number" || value instanceof Decimal;
}

export function toDecimal(n: Num): Decimal {
  return typeof n === "number" ? new Decimal(BigInt(n), 0) : n;
}

/** A decimal literal such as `2.50`; anything with an exponent or a suffix is refused by the caller. */
export function parseDecimalLiteral(text: string): Decimal {
  const dot = text.indexOf(".");
  return new Decimal(BigInt(text.replace(".", "")), text.length - dot - 1);
}

const pow10 = (n: number): bigint => 10n ** BigInt(n);
const digitCount = (n: bigint): number => (n === 0n ? 1 : (n < 0n ? -n : n).toString().length);
const abs = (n: bigint): bigint => (n < 0n ? -n : n);

export function add(a: Num, b: Num): Decimal {
  const x = toDecimal(a);
  const y = toDecimal(b);
  const scale = Math.max(x.scale, y.scale);
  return new Decimal(x.unscaled * pow10(scale - x.scale) + y.unscaled * pow10(scale - y.scale), scale);
}

export function subtract(a: Num, b: Num): Decimal {
  const y = toDecimal(b);
  return add(a, new Decimal(-y.unscaled, y.scale));
}

export function multiply(a: Num, b: Num): Decimal {
  const x = toDecimal(a);
  const y = toDecimal(b);
  return new Decimal(x.unscaled * y.unscaled, x.scale + y.scale);
}

export function compareNum(a: Num, b: Num): number {
  return toDecimal(a).compare(toDecimal(b));
}

export function negate(a: Decimal): Decimal {
  return new Decimal(-a.unscaled, a.scale);
}

/** Rounds `n / d` (positive) half up to an integer. */
function roundDiv(n: bigint, d: bigint): bigint {
  const q = n / d;
  return 2n * (n % d) >= d ? q + 1n : q;
}

/** `setScale(scale, HALF_UP)`. */
function setScale(x: Decimal, scale: number): Decimal {
  if (scale >= x.scale) return new Decimal(x.unscaled * pow10(scale - x.scale), scale);
  const q = roundDiv(abs(x.unscaled), pow10(x.scale - scale));
  return new Decimal(x.unscaled < 0n ? -q : q, scale);
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/**
 * Groovy's `/` on numbers: `BigDecimal.divide(divisor)` when the quotient is exact
 * (scale at least `a.scale - b.scale`, zeros stripped), otherwise a quotient of
 * `max(precision) + 10` digits, rounded half up, whose scale is cut to
 * `max(a.scale, b.scale, 10)`.
 */
export function divide(a: Num, b: Num, at: Position | null): Decimal {
  const x = toDecimal(a);
  const y = toDecimal(b);
  if (y.unscaled === 0n) throw new ScriptError("Division by zero", at);
  const preferred = x.scale - y.scale;
  if (x.unscaled === 0n) return new Decimal(0n, preferred);
  const negative = x.unscaled < 0n !== y.unscaled < 0n;
  // x / y = num / den
  let num = abs(x.unscaled) * pow10(Math.max(0, y.scale));
  let den = abs(y.unscaled) * pow10(Math.max(0, x.scale));
  const g = gcd(num, den);
  num /= g;
  den /= g;
  let twos = 0;
  let fives = 0;
  let rest = den;
  while (rest % 2n === 0n) (rest /= 2n, twos++);
  while (rest % 5n === 0n) (rest /= 5n, fives++);
  if (rest === 1n) {
    // Exact: num / den = q / 10^k.
    const k = Math.max(twos, fives);
    let q = (num * pow10(k)) / den;
    let scale = k;
    while (q % 10n === 0n && q !== 0n) (q /= 10n, scale--);
    if (scale < preferred) (q *= pow10(preferred - scale), (scale = preferred));
    return new Decimal(negative ? -q : q, scale);
  }
  const precision = Math.max(digitCount(x.unscaled), digitCount(y.unscaled)) + 10;
  // The quotient as an integer q of `precision` digits and a scale s: value = q / 10^s.
  const scaledFloor = (s: number): bigint => (s >= 0 ? (num * pow10(s)) / den : num / (den * pow10(-s)));
  let s = precision - (num.toString().length - den.toString().length) + 1;
  while (digitCount(scaledFloor(s)) > precision) s--;
  while (digitCount(scaledFloor(s)) < precision) s++;
  let q = s >= 0 ? roundDiv(num * pow10(s), den) : roundDiv(num, den * pow10(-s));
  if (digitCount(q) > precision) (q /= 10n, s--);
  // divide(MathContext) strips the zeros down to the preferred scale.
  while (s > preferred && q % 10n === 0n) (q /= 10n, s--);
  let result = new Decimal(negative ? -q : q, s);
  if (result.scale > Math.max(x.scale, y.scale, 10)) result = setScale(result, Math.max(x.scale, y.scale, 10));
  return result;
}

/** `%`: the sign of the dividend, scale of the more precise operand (verified on the cases of numbers). */
export function remainder(a: Num, b: Num, at: Position | null): Decimal {
  const x = toDecimal(a);
  const y = toDecimal(b);
  if (y.unscaled === 0n) throw new ScriptError("Division by zero", at);
  const scale = Math.max(x.scale, y.scale);
  const xs = x.unscaled * pow10(scale - x.scale);
  const ys = y.unscaled * pow10(scale - y.scale);
  return new Decimal(xs % ys, scale);
}

/** `**` with an integer exponent that is not negative; every other form gives a Double in Groovy and is refused. */
export function power(a: Num, b: Num, at: Position): Value {
  if (typeof b !== "number" || b < 0) throw new UnsupportedFeature("`**` with a negative or decimal exponent, which gives a Double", at);
  if (typeof a === "number") {
    const result = BigInt(a) ** BigInt(b);
    if (result > 2147483647n || result < -2147483648n) throw new UnsupportedFeature("A number outside the Integer range", at);
    return Number(result);
  }
  return new Decimal(a.unscaled ** BigInt(b), a.scale * b);
}

export function decimalAbs(a: Decimal): Decimal {
  return new Decimal(abs(a.unscaled), a.scale);
}

/** `round()` and `round(n)` on a BigDecimal: `setScale(n, HALF_UP)`. */
export function round(a: Decimal, digits: number, at: Position): Decimal {
  if (digits < 0) throw new UnsupportedFeature("`round` with a negative number of digits", at);
  return setScale(a, digits);
}

/** `toInteger()` on a BigDecimal: truncates toward zero. */
export function truncate(a: Decimal): number {
  const q = a.scale <= 0 ? a.unscaled * pow10(-a.scale) : a.unscaled / pow10(a.scale);
  if (q > 2147483647n || q < -2147483648n) throw new UnsupportedFeature("A number outside the Integer range");
  return Number(q);
}

/** A number result: an integer stays an Integer. */
export function bitwise(op: string, left: number, right: number): number {
  switch (op) {
    case "&":
      return left & right;
    case "|":
      return left | right;
    case "^":
      return left ^ right;
    case "<<":
      return left << right;
    default:
      return left >> right;
  }
}

/** Methods of Integer and BigDecimal; `undefined` when the method is not one of them. */
export function numberMethod(object: Num, name: string, args: Value[], at: Position): Value | undefined {
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`, at);
  };
  if (typeof object === "number") {
    switch (name) {
      case "abs":
        arity(0);
        return integer(Math.abs(object));
      case "intdiv": {
        arity(1);
        const divisor = args[0];
        if (typeof divisor !== "number") throw new UnsupportedFeature(`\`intdiv\` with a ${typeName(divisor ?? null)}`, at);
        if (divisor === 0) throw new ScriptError("/ by zero", at);
        return integer(Math.trunc(object / divisor));
      }
    }
    return undefined;
  }
  switch (name) {
    case "abs":
      arity(0);
      return decimalAbs(object);
    case "toInteger":
      arity(0);
      return truncate(object);
    case "round": {
      if (args.length > 1) throw new UnsupportedFeature(`\`round\` with ${args.length} arguments`, at);
      const digits = args[0] ?? 0;
      if (typeof digits !== "number") throw new UnsupportedFeature("`round` with a digits argument that is not an integer", at);
      return round(object, digits, at);
    }
  }
  return undefined;
}
