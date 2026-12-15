/**
 * The methods of List and Iterable documented on
 * https://docs.seqera.io/nextflow/reference/stdlib-types/list and `/iterable`
 * (family 2 of the coverage plan, #137). Every behaviour here was probed with
 * the pinned Nextflow and is recorded in conformance/cases/list-methods*.
 * What the probe could not settle is refused rather than guessed.
 */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { add, compareNum, isNum } from "./numbers.js";
import { Duration } from "./duration.js";
import { MemoryUnit } from "./memory.js";
import { NfSet } from "./sets.js";
import { Bag, Closure, Decimal, equals, format, hashKey, integer, isMap, truth, typeName, type GMap, type MapKey, type Value } from "./values.js";

/** Returned when the method is not one of this module's. */
export const NOT_HANDLED = Symbol("not handled");

type Call = (closure: Closure, args: Value[]) => Value;

/** Methods whose result the simulator cannot represent faithfully: refused, with the reason. */
const NOT_RECOMMENDED: Readonly<Record<string, string>> = {
  getIndices: "`getIndices` returns a range, which the simulator does not support",
};

function closureOf(value: Value | undefined, name: string, ...counts: number[]): Closure {
  if (!(value instanceof Closure)) throw new UnsupportedFeature(`\`${name}\` without a closure`);
  if (!counts.includes(value.paramCount)) {
    throw new UnsupportedFeature(`\`${name}\` with a closure of ${value.paramCount} parameter(s): it takes ${counts.join(" or ")}`);
  }
  return value;
}

function intArg(value: Value | undefined, name: string): number {
  if (typeof value !== "number") throw new UnsupportedFeature(`\`${name}\` with an argument that is not an integer`);
  return value;
}

type Kind = "number" | "string" | "boolean" | "duration" | "memory";

/** Integers and decimals mix freely (Groovy compares numbers by value); a number and a string do not (not verified). */
function kindOf(value: Value): string {
  if (value instanceof Duration) return "duration";
  if (value instanceof MemoryUnit) return "memory";
  return isNum(value) ? "number" : typeof value;
}

/** Values Java can compare with `compareTo`: all numbers, all strings or all booleans. */
function comparableKind(values: readonly Value[], what: string): Kind | null {
  if (values.length === 0) return null;
  const kind = kindOf(values[0]!);
  if ((kind !== "number" && kind !== "string" && kind !== "boolean" && kind !== "duration" && kind !== "memory") || values.some((v) => kindOf(v) !== kind)) {
    throw new UnsupportedFeature(`${what} of values that are not all numbers, all strings, all booleans, all durations or all memory sizes`);
  }
  return kind;
}

function compareValues(a: Value, b: Value): number {
  if (a instanceof Duration) return Math.sign(a.ms - (b as Duration).ms);
  if (a instanceof MemoryUnit) return Math.sign(a.bytes - (b as MemoryUnit).bytes);
  if (a instanceof Decimal || b instanceof Decimal) return compareNum(a as Decimal, b as Decimal);
  if (typeof a === "boolean") return Number(a) - Number(b as boolean);
  return a === b ? 0 : (a as number | string) < (b as number | string) ? -1 : 1;
}

/** A comparison made of a closure: one parameter maps to a key, two parameters compare. */
function comparator(closure: Closure, call: Call, items: readonly Value[], what: string): (a: Value, b: Value) => number {
  if (closure.paramCount === 2) {
    return (a, b) => {
      const result = call(closure, [a, b]);
      if (typeof result !== "number") throw new UnsupportedFeature(`${what} with a comparator that does not return an integer`);
      return result;
    };
  }
  const keys = new Map<Value, Value>();
  for (const item of items) keys.set(item, call(closure, [item]));
  comparableKind([...keys.values()], what);
  return (a, b) => compareValues(keys.get(a)!, keys.get(b)!);
}

function sortedCopy(list: readonly Value[], args: Value[], call: Call, name: string): Value[] {
  if (args.length === 0) {
    comparableKind(list, `\`${name}\``);
    return [...list].sort(compareValues);
  }
  const closure = closureOf(args[0], name, 1, 2);
  // A key closure runs once per element (items are keyed by position, so duplicates are fine).
  if (closure.paramCount === 1) {
    const keyed = list.map((item, i) => ({ item, key: call(closure, [item]), i }));
    comparableKind(keyed.map((k) => k.key), `\`${name}\``);
    return keyed.sort((a, b) => compareValues(a.key, b.key)).map((k) => k.item);
  }
  const compare = comparator(closure, call, list, `\`${name}\``);
  return [...list].sort(compare);
}

/** `max`/`min`: the first of the equal extremes wins, an empty list gives null. */
function extreme(list: readonly Value[], args: Value[], call: Call, name: "max" | "min"): Value {
  if (list.length === 0) return null;
  let compare: (a: Value, b: Value) => number;
  if (args.length === 0) {
    comparableKind(list, `\`${name}\``);
    compare = compareValues;
  } else {
    compare = comparator(closureOf(args[0], name, 1, 2), call, list, `\`${name}\``);
  }
  let best: Value = list[0]!;
  for (const item of list.slice(1)) {
    const order = compare(item, best);
    if (name === "max" ? order > 0 : order < 0) best = item;
  }
  return best;
}

/** `sum`: numbers add (exactly, once a decimal is in), strings and lists concatenate; an empty list sums to null. */
function sum(values: readonly Value[]): Value {
  if (values.length === 0) return null;
  if (values.every((v) => v instanceof Duration)) return new Duration((values as Duration[]).reduce((a, b) => a + b.ms, 0));
  if (values.every((v) => v instanceof MemoryUnit)) return new MemoryUnit((values as MemoryUnit[]).reduce((a, b) => a + b.bytes, 0));
  if (values.some((v) => v instanceof Decimal) && values.every(isNum)) return (values as Decimal[]).reduce((a, b) => add(a, b));
  if (values.every((v) => typeof v === "number")) return integer((values as number[]).reduce((a, b) => a + b, 0));
  if (values.every((v) => typeof v === "string")) return (values as string[]).join("");
  if (values.every((v) => Array.isArray(v))) return (values as Value[][]).flat(1);
  throw new UnsupportedFeature("`sum` of values that are not all numbers, all strings or all lists");
}

/** `sort(false)` and `unique(false)` work on a copy; the flag may only come first. */
function mutateFlag(args: Value[], name: string): [boolean, Value[]] {
  if (typeof args[0] === "boolean") return [args[0] === false, args.slice(1)];
  if (args.length > 1) throw new UnsupportedFeature(`\`${name}\` with these arguments`);
  return [false, args];
}

function flatten(list: readonly Value[]): Value[] {
  return list.flatMap((item) => (Array.isArray(item) ? flatten(item) : item instanceof NfSet ? flatten(item.items) : [item]));
}

/** The first of each equal element (or key, or comparator class), in order. */
function uniqueOf(list: readonly Value[], args: Value[], call: Call, name: string): Value[] {
  if (args.length > 1) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  const kept: Value[] = [];
  if (args.length === 0) {
    comparableKind(list, `\`${name}\``);
    // With a decimal in the list, 1.0, 1 and 1.00 are one value (probed): numbers are compared, not hashed.
    if (list.some((v) => v instanceof Decimal)) {
      for (const item of list) if (!kept.some((k) => compareNum(k as Decimal, item as Decimal) === 0)) kept.push(item);
      return kept;
    }
    if (list.some((v) => v instanceof Duration || v instanceof MemoryUnit)) {
      for (const item of list) if (!kept.some((k) => compareValues(k, item) === 0)) kept.push(item);
      return kept;
    }
    const seen = new Set<string>();
    for (const item of list) if (!seen.has(hashKey(item))) (seen.add(hashKey(item)), kept.push(item));
    return kept;
  }
  const closure = closureOf(args[0], name, 1, 2);
  if (closure.paramCount === 1) {
    const seen = new Set<string>();
    for (const item of list) {
      const key = hashKey(call(closure, [item]));
      if (!seen.has(key)) (seen.add(key), kept.push(item));
    }
    return kept;
  }
  const compare = comparator(closure, call, list, `\`${name}\``);
  for (const item of list) if (!kept.some((k) => compare(k, item) === 0)) kept.push(item);
  return kept;
}

/** `plus` and `+`: a list is concatenated, anything else (even null, or a list in a list) is appended. */
export function listPlus(list: readonly Value[], other: Value): Value[] {
  return Array.isArray(other) ? [...list, ...other] : [...list, other];
}

/** `minus` and `-`: every element equal to one of the other list's (or to the single value) is removed. */
export function listMinus(list: readonly Value[], other: Value): Value[] {
  const out = Array.isArray(other) ? other : [other];
  return list.filter((item) => !out.some((o) => equals(item, o)));
}

/** The entries one closure result stands for: a list is [key, value] (a short one pads with null), a map adds its entries, null nothing. */
function entriesOf(result: Value, what: string): [MapKey, Value][] {
  if (result === null) return [];
  if (isMap(result)) return [...result];
  if (Array.isArray(result)) {
    const key = result[0] ?? null;
    if (typeof key !== "string" && typeof key !== "number" && typeof key !== "boolean") {
      throw new UnsupportedFeature(`${what} with a key that is a ${typeName(key)}: a map key must be a string, an integer or a boolean`);
    }
    return [[key, result[1] ?? null]];
  }
  throw new UnsupportedFeature(`${what} with a closure that returns a ${typeName(result)}: it must return a [key, value] list or a map`);
}

function collectEntries(list: readonly Value[], args: Value[], call: Call): GMap {
  if (args.length > 1) throw new UnsupportedFeature(`\`collectEntries\` with ${args.length} arguments`);
  const closure = args.length === 1 ? closureOf(args[0], "collectEntries", 1) : null;
  const map: GMap = new Map();
  for (const item of list) {
    for (const [k, v] of entriesOf(closure === null ? item : call(closure, [item]), "`collectEntries`")) map.set(k, v);
  }
  return map;
}

function collate(list: readonly Value[], args: Value[]): Value {
  let keepRemainder = true;
  const rest = [...args];
  if (typeof rest.at(-1) === "boolean") keepRemainder = rest.pop() as boolean;
  if (rest.length < 1 || rest.length > 2) throw new UnsupportedFeature("`collate` with these arguments");
  const size = intArg(rest[0], "collate");
  const step = rest.length === 2 ? intArg(rest[1], "collate") : size;
  if (size < 1 || step < 1) throw new UnsupportedFeature("`collate` with a size or a step below 1");
  const chunks: Value[][] = [];
  for (let i = 0; i < list.length; i += step) chunks.push(list.slice(i, i + size));
  return keepRemainder ? chunks : chunks.filter((c) => c.length === size);
}

const MUTATORS = new Set(["add", "addAll", "remove", "removeAt", "removeAll", "removeIf", "clear", "pop", "push", "set"]);

function outOfBounds(index: number, length: number, at: Position): never {
  throw new ScriptError(`Index ${index} out of bounds for length ${length}`, at);
}

function whole(value: Value | undefined, name: string): number {
  if (typeof value !== "number") throw new UnsupportedFeature(`\`${name}\` with an index that is not an integer`);
  return value;
}

/**
 * The methods that change the list in place (conformance case list-mutators),
 * with Groovy's results: `remove(int)` takes an index, as does `removeAt`;
 * `push` and `pop` work at the front of the list (probed with Nextflow 26.10.7).
 */
function mutate(list: Value[], name: string, args: Value[], call: Call, at: Position): Value {
  if (list instanceof Bag) throw new UnsupportedFeature(`\`${name}\` on the result of \`collect\` or \`groupTuple\``, at);
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  };
  const listArg = (value: Value | undefined): Value[] => {
    if (!Array.isArray(value)) throw new UnsupportedFeature(`\`${name}\` with something other than a list`);
    return value;
  };
  switch (name) {
    case "add": {
      if (args.length === 1) {
        list.push(args[0]!);
        return true;
      }
      arity(2);
      const i = whole(args[0], name);
      if (i < 0 || i > list.length) throw new ScriptError(`Index: ${i}, Size: ${list.length}`, at);
      list.splice(i, 0, args[1]!);
      return null;
    }
    case "addAll": {
      if (args.length === 1) {
        const items = [...listArg(args[0])];
        list.push(...items);
        return items.length > 0;
      }
      arity(2);
      const i = whole(args[0], name);
      if (i < 0 || i > list.length) throw new ScriptError(`Index: ${i}, Size: ${list.length}`, at);
      const items = [...listArg(args[1])];
      list.splice(i, 0, ...items);
      return items.length > 0;
    }
    case "remove":
    case "removeAt": {
      arity(1);
      const key = args[0]!;
      if (typeof key === "number") {
        if (key < 0 || key >= list.length) outOfBounds(key, list.length, at);
        return list.splice(key, 1)[0]!;
      }
      if (name === "removeAt") throw new UnsupportedFeature("`removeAt` with an index that is not an integer");
      if (typeof key !== "string") throw new UnsupportedFeature(`\`remove\` with a ${typeName(key)}`);
      const found = list.findIndex((item) => equals(item, key));
      if (found < 0) return false;
      list.splice(found, 1);
      return true;
    }
    case "removeAll":
    case "removeIf": {
      arity(1);
      const test = args[0];
      let drop: (item: Value) => boolean;
      if (test instanceof Closure) drop = (item) => truth(call(test, [item]));
      else if (name === "removeAll") {
        const others = listArg(test);
        drop = (item) => others.some((other) => equals(item, other));
      } else throw new UnsupportedFeature("`removeIf` without a closure");
      const kept = list.filter((item) => !drop(item));
      const changed = kept.length !== list.length;
      list.splice(0, list.length, ...kept);
      return changed;
    }
    case "clear":
      arity(0);
      list.length = 0;
      return null;
    case "pop":
      arity(0);
      if (list.length === 0) throw new ScriptError("Cannot pop() an empty List", at);
      return list.shift()!;
    case "push":
      arity(1);
      list.unshift(args[0]!);
      return true;
    default: {
      arity(2);
      const i = whole(args[0], name);
      if (i < 0 || i >= list.length) outOfBounds(i, list.length, at);
      const old = list[i]!;
      list[i] = args[1]!;
      return old;
    }
  }
}

export function listMethod(list: Value[], name: string, args: Value[], call: Call, at: Position): Value | typeof NOT_HANDLED {
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  };
  const notRecommended = NOT_RECOMMENDED[name];
  if (notRecommended !== undefined) throw new UnsupportedFeature(notRecommended, at);
  if (MUTATORS.has(name)) return mutate(list, name, args, call, at);
  switch (name) {
    case "any":
    case "every": {
      arity(1);
      const closure = closureOf(args[0], name, 1);
      return name === "any" ? list.some((item) => truth(call(closure, [item]))) : list.every((item) => truth(call(closure, [item])));
    }
    case "inject": {
      if (args.length !== 1 && args.length !== 2) throw new UnsupportedFeature(`\`inject\` with ${args.length} arguments`);
      const closure = closureOf(args.at(-1), name, 2);
      let items = list;
      let acc: Value;
      if (args.length === 2) acc = args[0]!;
      else {
        if (list.length === 0) throw new ScriptError("Cannot call inject() on an empty collection without passing an initial value.", at);
        acc = list[0]!;
        items = list.slice(1);
      }
      for (const item of items) acc = call(closure, [acc, item]);
      return acc;
    }
    case "sort": {
      // In place (the list itself is returned); `sort(false)` sorts a copy. Probed: conformance case list-sort-unique.
      const [copy, rest] = mutateFlag(args, name);
      const sorted = sortedCopy(list, rest, call, name);
      return copy ? sorted : (list.splice(0, list.length, ...sorted), list);
    }
    case "unique": {
      const [copy, rest] = mutateFlag(args, name);
      const kept = uniqueOf(list, rest, call, name);
      return copy ? kept : (list.splice(0, list.length, ...kept), list);
    }
    case "flatten":
      arity(0);
      return flatten(list);
    case "toSorted":
      if (args.length > 1) throw new UnsupportedFeature(`\`toSorted\` with ${args.length} arguments`);
      return sortedCopy(list, args, call, name);
    case "toUnique":
      if (args.length > 1) throw new UnsupportedFeature(`\`toUnique\` with ${args.length} arguments`);
      return uniqueOf(list, args, call, name);
    case "max":
    case "min":
      if (args.length > 1) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
      return extreme(list, args, call, name);
    case "sum": {
      if (args.length === 0) return sum(list);
      // `sum(initial)` and `sum(initial) { closure }`: the initial value comes first (probed; an empty list gives it back).
      const initial = args.length >= 1 && !(args[0] instanceof Closure) ? args[0]! : undefined;
      const rest = initial === undefined ? args : args.slice(1);
      if (rest.length > 1 || (initial === undefined && rest.length !== 1)) throw new UnsupportedFeature(`\`sum\` with ${args.length} arguments`);
      const items = rest.length === 1 ? list.map((item) => call(closureOf(rest[0], name, 1), [item])) : list;
      if (initial === undefined) return sum(items);
      return items.length === 0 ? initial : sum([initial, ...items]);
    }
    case "toSet":
      // A HashSet: printed in the order of its table, which sets.ts reproduces (conformance case sets).
      arity(0);
      return NfSet.hashed(list, list.length);
    case "drop":
      // A negative count drops nothing (probed); anything but an integer is a Groovy error, so it is refused.
      arity(1);
      return list.slice(Math.max(0, intArg(args[0], name)));
    case "count": {
      if (args.length !== 1) throw new UnsupportedFeature(`\`count\` with ${args.length} arguments`);
      const [what] = args;
      if (what instanceof Closure) {
        const closure = closureOf(what, name, 1);
        return list.filter((item) => truth(call(closure, [item]))).length;
      }
      return list.filter((item) => equals(item, what!)).length;
    }
    case "collectEntries":
      return collectEntries(list, args, call);
    case "eachWithIndex": {
      arity(1);
      const closure = closureOf(args[0], name, 2);
      list.forEach((item, i) => call(closure, [item, i]));
      return list;
    }
    case "plus":
      arity(1);
      return listPlus(list, args[0]!);
    case "minus":
      arity(1);
      return listMinus(list, args[0]!);
    case "join":
      // join() has the empty string as its separator; join(sep) is the older implementation.
      if (args.length !== 0) return NOT_HANDLED;
      return list.map(format).join("");
    case "collectMany": {
      arity(1);
      const closure = closureOf(args[0], name, 1);
      return list.flatMap((item) => {
        const result = call(closure, [item]);
        if (result instanceof NfSet) return result.items;
        if (!Array.isArray(result)) throw new UnsupportedFeature(`\`collectMany\` with a closure that returns a ${typeName(result)}`);
        return result;
      });
    }
    case "take": {
      arity(1);
      return list.slice(0, Math.max(0, intArg(args[0], name)));
    }
    case "takeWhile": {
      arity(1);
      const closure = closureOf(args[0], name, 1);
      const end = list.findIndex((item) => !truth(call(closure, [item])));
      return end < 0 ? [...list] : list.slice(0, end);
    }
    case "reverse":
      arity(0);
      return [...list].reverse();
    case "head":
      arity(0);
      if (list.length === 0) throw new ScriptError("Cannot access first() element from an empty List", at);
      return list[0]!;
    case "tail":
      arity(0);
      if (list.length === 0) throw new ScriptError("Cannot access tail() for an empty iterable", at);
      return list.slice(1);
    case "init":
      arity(0);
      if (list.length === 0) throw new ScriptError("Cannot access init() for an empty Iterable", at);
      return list.slice(0, -1);
    case "subList": {
      arity(2);
      const from = intArg(args[0], name);
      const to = intArg(args[1], name);
      if (from < 0 || to > list.length || from > to) throw new UnsupportedFeature("`subList` with indexes outside the list", at);
      return list.slice(from, to);
    }
    case "withIndex":
      arity(0);
      return list.map((item, i) => [item, i]);
    case "collate":
      return collate(list, args);
    case "intersect": {
      arity(1);
      const right = args[0];
      if (!Array.isArray(right)) throw new UnsupportedFeature("`intersect` with an argument that is not a list");
      return list.filter((item) => right.some((other) => equals(item, other)));
    }
    default:
      return NOT_HANDLED;
  }
}
