/**
 * More channel operators (family 8 of the coverage plan, #137): `flatMap`,
 * `unique`, `distinct`, `count`, `concat`, `ifEmpty`, `last`, `take`,
 * `buffer`, `toSortedList`, `sum`, `min`, `max`, `randomSample`, `reduce`,
 * `until`, `subscribe`, `first` with a condition, `tap`. Each behaviour was
 * probed with the pinned Nextflow and is recorded in conformance/cases/operators-*.
 * Items an operator keeps back without passing on are reported as `filter`
 * discards (the trace has no more specific reason for them yet).
 */
import type { Position } from "../ast/nodes.js";
import { Channel, requireChannel, simpleOperator } from "./dataflow.js";
import { UnsupportedFeature } from "./errors.js";
import type { Named, OperatorContext } from "./operators.js";
import { Closure, NfPath, equals, hashKey, integer, truth, typeName, type Value } from "./values.js";
import { NfSet } from "./sets.js";

type Pending = { value: Value; item: number };

function noNamed(name: string, named: Named): void {
  if (named.size > 0) throw new UnsupportedFeature(`Options of \`${name}\` (${[...named.keys()].join(", ")})`);
}

function noArgs(name: string, args: Value[]): void {
  if (args.length > 0) throw new UnsupportedFeature(`\`${name}\` with arguments`);
}

function closureOf(name: string, value: Value | undefined, ...counts: number[]): Closure {
  if (!(value instanceof Closure)) throw new UnsupportedFeature(`\`${name}\` without a closure`);
  if (!counts.includes(value.paramCount)) throw new UnsupportedFeature(`\`${name}\` with a closure of ${value.paramCount} parameter(s): it takes ${counts.join(" or ")}`);
  return value;
}

function optionalClosure(name: string, args: Value[], ...counts: number[]): Closure | null {
  if (args.length === 0) return null;
  if (args.length > 1) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  return closureOf(name, args[0], ...counts);
}

function intArg(name: string, value: Value | undefined): number {
  if (typeof value !== "number") throw new UnsupportedFeature(`\`${name}\` with an argument that is not an integer`);
  return value;
}

type Kind = "number" | "string";

function comparable(name: string, values: readonly Value[]): Kind | null {
  if (values.length === 0) return null;
  const kind = typeof values[0];
  if ((kind !== "number" && kind !== "string") || values.some((v) => typeof v !== kind)) {
    throw new UnsupportedFeature(`\`${name}\` of values that are not all integers or all strings`);
  }
  return kind;
}

const compareValues = (a: Value, b: Value): number => (a === b ? 0 : (a as number | string) < (b as number | string) ? -1 : 1);

/** Groovy's order of two lists: the shorter first, then the first element that differs (numbers with numbers, strings with strings). */
function compareLists(name: string): (a: Value, b: Value) => number {
  return (a, b) => {
    const [x, y] = [a as Value[], b as Value[]];
    if (x.length !== y.length) return x.length < y.length ? -1 : 1;
    for (let i = 0; i < x.length; i++) {
      const [p, q] = [x[i]!, y[i]!];
      if (typeof p !== typeof q || (typeof p !== "number" && typeof p !== "string")) {
        throw new UnsupportedFeature(`\`${name}\` of lists whose elements are not all integers or all strings at the same position`);
      }
      if (p !== q) return p < q ? -1 : 1;
    }
    return 0;
  };
}

/** A comparison from no closure, a key closure (one parameter) or a comparator (two). */
function comparison(name: string, ctx: OperatorContext, closure: Closure | null, items: readonly Value[]): (a: Value, b: Value) => number {
  if (closure === null) {
    comparable(name, items);
    return compareValues;
  }
  if (closure.paramCount === 2) {
    return (a, b) => {
      const result = ctx.call(closure, [a, b]);
      if (typeof result !== "number") throw new UnsupportedFeature(`\`${name}\` with a comparator that does not return an integer`);
      return result;
    };
  }
  const keys = new Map<Value, Value>(items.map((item) => [item, ctx.call(closure, [item])]));
  comparable(name, [...keys.values()]);
  return (a, b) => compareValues(keys.get(a)!, keys.get(b)!);
}

/** java.util.Random, enough for `randomSample` with a seed (the generator is specified by the JDK). */
class JavaRandom {
  private seed: bigint;
  private static readonly MASK = (1n << 48n) - 1n;

  constructor(seed: number) {
    this.seed = (BigInt(seed) ^ 0x5deece66dn) & JavaRandom.MASK;
  }

  private next(bits: number): number {
    this.seed = (this.seed * 0x5deece66dn + 0xbn) & JavaRandom.MASK;
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }

  nextInt(bound: number): number {
    if ((bound & -bound) === bound) return Number((BigInt(bound) * BigInt(this.next(31))) >> 31n);
    for (;;) {
      const bits = this.next(31);
      const value = bits % bound;
      if (bits - value + (bound - 1) <= 2147483647) return value;
    }
  }

  /** `Collections.shuffle(list, rnd)`. */
  shuffle<T>(list: T[]): void {
    for (let i = list.length; i > 1; i--) {
      const j = this.nextInt(i);
      [list[i - 1], list[j]] = [list[j]!, list[i - 1]!];
    }
  }
}

/** Emits `value` once the input is done: the common shape of `count`, `sum`, `min`, `max`, `toSortedList`, `last`. */
function atEnd(
  ctx: OperatorContext,
  source: Channel,
  kind: string,
  at: Position | null,
  finish: (pending: Pending[]) => Value,
): Channel {
  const node = ctx.network.node(kind, at);
  const out = ctx.network.channel(node);
  const pending: Pending[] = [];
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => void pending.push({ value, item }),
    onComplete: () => {
      out.emit(finish(pending), pending.map((p) => p.item));
      out.close();
    },
  });
  return out;
}

export function moreOperator(ctx: OperatorContext, source: Channel, method: string, named: Named, args: Value[], at: Position | null): Channel | undefined {
  const net = ctx.network;
  switch (method) {
    case "flatMap": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1);
      return simpleOperator(net, source, method, at, (value, item, out) => {
        const result = closure === null ? value : ctx.call(closure, [value]);
        if (result instanceof Map) throw new UnsupportedFeature("`flatMap` with a closure that returns a map");
        const items = Array.isArray(result) ? result : result instanceof NfSet ? result.items : [result];
        if (items.length === 0) net.discard(out.node, item, "filter");
        for (const each of items) out.emit(each, [item]);
      });
    }
    case "unique": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1);
      const seen = new Set<string>();
      return simpleOperator(net, source, method, at, (value, item, out) => {
        const key = hashKey(closure === null ? value : ctx.call(closure, [value]));
        if (seen.has(key)) net.discard(out.node, item, "filter");
        else (seen.add(key), out.emit(value, [item]));
      });
    }
    case "distinct": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1);
      let previous: Value = null;
      let first = true;
      return simpleOperator(net, source, method, at, (value, item, out) => {
        const key = closure === null ? value : ctx.call(closure, [value]);
        if (!first && equals(key, previous)) net.discard(out.node, item, "filter");
        else out.emit(value, [item]);
        first = false;
        previous = key;
      });
    }
    case "count": {
      noNamed(method, named);
      if (args.length > 1) throw new UnsupportedFeature("`count` with several arguments");
      const [arg] = args;
      if (arg instanceof Closure) closureOf(method, arg, 1);
      else if (arg !== undefined && typeof arg !== "number" && typeof arg !== "string" && typeof arg !== "boolean") {
        throw new UnsupportedFeature(`\`count\` with a ${typeName(arg)}`);
      }
      return atEnd(ctx, source, method, at, (pending) => {
        if (arg === undefined) return pending.length;
        if (arg instanceof Closure) return pending.filter((p) => truth(ctx.call(arg, [p.value]))).length;
        return pending.filter((p) => equals(p.value, arg)).length;
      });
    }
    case "concat": {
      noNamed(method, named);
      if (args.length === 0) throw new UnsupportedFeature("`concat` without a channel argument");
      const sources = [source, ...args.map((a) => requireChannel(a, method))];
      if (sources.some((c) => c.mode === "value")) throw new UnsupportedFeature("concat with value input");
      const node = net.node(method, at);
      const out = net.channel(node);
      const held: Pending[][] = sources.map(() => []);
      const done = sources.map(() => false);
      let current = 0;
      const advance = (): void => {
        while (current < sources.length && done[current]) {
          current++;
          for (const p of held[current] ?? []) out.emit(p.value, [p.item]);
        }
        if (current === sources.length) out.close();
      };
      const operator = {
        node,
        onNext(port: number, value: Value, item: number) {
          if (port === current) out.emit(value, [item]);
          else held[port]!.push({ value, item });
        },
        onComplete(port: number) {
          done[port] = true;
          advance();
        },
      };
      sources.forEach((s, i) => net.subscribe(s, operator, i));
      return out;
    }
    case "ifEmpty": {
      noNamed(method, named);
      if (args.length !== 1) throw new UnsupportedFeature(`\`ifEmpty\` with ${args.length} arguments`);
      const [fallback] = args;
      if (fallback === null) throw new UnsupportedFeature("`ifEmpty` with a null value");
      if (fallback instanceof Closure) closureOf(method, fallback, 0);
      else if (fallback instanceof Channel) throw new UnsupportedFeature("`ifEmpty` with a channel");
      const node = net.node(method, at);
      const out = net.channel(node);
      let seen = false;
      net.subscribe(source, {
        node,
        onNext: (_port, value, item) => {
          seen = true;
          out.emit(value, [item]);
        },
        onComplete: () => {
          if (!seen) {
            const value = fallback instanceof Closure ? ctx.call(fallback, []) : fallback!;
            if (value === null) throw new UnsupportedFeature("`ifEmpty` with a closure that returns null");
            out.emit(value, []);
          }
          out.close();
        },
      });
      return out;
    }
    case "first": {
      // `first()` is in operators.ts; `first { condition }` is here.
      if (args.length !== 1) return undefined;
      noNamed(method, named);
      const closure = closureOf(method, args[0], 1);
      const node = net.node(method, at);
      const out = net.channel(node, 0, "value");
      let found = false;
      net.subscribe(source, {
        node,
        onNext: (_port, value, item) => {
          if (!found && truth(ctx.call(closure, [value]))) {
            found = true;
            out.emit(value, [item]);
          } else net.discard(node, item, "filter");
        },
        onComplete: () => out.close(),
      });
      return out;
    }
    case "last":
      noNamed(method, named);
      noArgs(method, args);
      // An empty input gives null, probed.
      return atEnd(ctx, source, method, at, (pending) => pending.at(-1)?.value ?? null);
    case "take": {
      noNamed(method, named);
      if (args.length !== 1) throw new UnsupportedFeature(`\`take\` with ${args.length} arguments`);
      const n = intArg(method, args[0]);
      // `take(0)` never ends in Nextflow 26.10.7 (probed: the run hangs).
      if (n === 0) throw new UnsupportedFeature("`take(0)`, which never completes in Nextflow");
      let taken = 0;
      return simpleOperator(net, source, method, at, (value, item, out) => {
        if (n < 0 || taken < n) {
          taken++;
          out.emit(value, [item]);
        } else net.discard(out.node, item, "filter");
      });
    }
    case "until": {
      noNamed(method, named);
      const closure = closureOf(method, args[0], 1);
      if (args.length !== 1) throw new UnsupportedFeature(`\`until\` with ${args.length} arguments`);
      let stopped = false;
      return simpleOperator(net, source, method, at, (value, item, out) => {
        if (!stopped && truth(ctx.call(closure, [value]))) stopped = true;
        if (stopped) net.discard(out.node, item, "filter");
        else out.emit(value, [item]);
      });
    }
    case "buffer": {
      const options = new Map(named);
      const size = options.get("size");
      options.delete("size");
      const remainder = options.get("remainder") ?? false;
      options.delete("remainder");
      if (args.length > 0) throw new UnsupportedFeature("`buffer` with a positional argument");
      if (options.size > 0) throw new UnsupportedFeature(`Options of \`buffer\` (${[...options.keys()].join(", ")})`);
      if (typeof size !== "number" || size < 1) throw new UnsupportedFeature("`buffer` without a positive `size`");
      if (typeof remainder !== "boolean") throw new UnsupportedFeature("`buffer` with a `remainder` that is not a boolean");
      const node = net.node(method, at);
      const out = net.channel(node);
      let chunk: Pending[] = [];
      net.subscribe(source, {
        node,
        onNext: (_port, value, item) => {
          chunk.push({ value, item });
          if (chunk.length === size) {
            out.emit(chunk.map((p) => p.value), chunk.map((p) => p.item));
            chunk = [];
          }
        },
        onComplete: () => {
          if (chunk.length > 0 && remainder) out.emit(chunk.map((p) => p.value), chunk.map((p) => p.item));
          else for (const p of chunk) net.discard(node, p.item, "filter");
          out.close();
        },
      });
      return out;
    }
    case "collate": {
      // collate(size), collate(size, keepRemainder), collate(size, step), collate(size, step, keepRemainder)
      noNamed(method, named);
      if (source.mode === "value") throw new UnsupportedFeature("collate on value channel");
      const [size, second, third] = args;
      if (typeof size !== "number" || size < 1 || args.length < 1 || args.length > 3) throw new UnsupportedFeature("`collate` without a positive size");
      let step = size;
      let keep = true;
      if (typeof second === "boolean") keep = second;
      else if (second !== undefined) {
        if (typeof second !== "number" || second < 1) throw new UnsupportedFeature("`collate` with a step that is not a positive integer");
        step = second;
      }
      if (third !== undefined) {
        if (typeof third !== "boolean" || typeof second !== "number") throw new UnsupportedFeature("`collate` with these arguments");
        keep = third;
      }
      // A step larger than the size makes Nextflow fail with "Cannot access first() element from an empty List" (probed).
      if (step > size) throw new UnsupportedFeature("`collate` with a step larger than the size (Nextflow itself fails on it)");
      const node = net.node(method, at);
      const out = net.channel(node);
      let window: Pending[] = [];
      const emit = (): void => {
        out.emit(window.map((p) => p.value), window.map((p) => p.item));
      };
      net.subscribe(source, {
        node,
        onNext: (_port, value, item) => {
          window.push({ value, item });
          if (window.length === size) {
            emit();
            window = window.slice(step);
          }
        },
        onComplete: () => {
          while (window.length > 0 && keep) {
            emit();
            window = window.slice(step);
          }
          for (const p of window) net.discard(node, p.item, "filter");
          out.close();
        },
      });
      return out;
    }
    case "transpose": {
      // Each list column (or the ones in `by`) unfolds in parallel; the other elements repeat (conformance case collate-transpose).
      const only = new Map(named);
      const by = only.get("by");
      only.delete("by");
      if (only.size > 0 || args.length > 0) throw new UnsupportedFeature("`transpose` with options other than `by`");
      const columns = by === undefined ? null : Array.isArray(by) ? by : [by];
      if (columns !== null && columns.some((c) => typeof c !== "number" || c < 0)) throw new UnsupportedFeature("`transpose` with a `by` that is not a position");
      return simpleOperator(net, source, method, at, (value, item, out) => {
        if (!Array.isArray(value)) throw new UnsupportedFeature(`\`transpose\` on a ${typeName(value)}`);
        const picked = value.map((v, i) => i).filter((i) => (columns === null ? Array.isArray(value[i]) : columns.includes(i)));
        if (picked.length === 0 || picked.some((i) => !Array.isArray(value[i]))) throw new UnsupportedFeature("`transpose` on a tuple with no list to unfold, or where `by` points at something else than a list");
        const length = (value[picked[0]!] as Value[]).length;
        if (picked.some((i) => (value[i] as Value[]).length !== length)) throw new UnsupportedFeature("`transpose` on lists of different sizes");
        if (length === 0) net.discard(out.node, item, "split-empty");
        for (let k = 0; k < length; k++) out.emit(value.map((v, i) => (picked.includes(i) ? (v as Value[])[k]! : v)), [item]);
      });
    }
    case "merge": {
      noNamed(method, named);
      if (args.length !== 1 || !(args[0] instanceof Channel)) throw new UnsupportedFeature("`merge` without a channel as its only argument");
      const other = args[0];
      if (source.mode === "value" || other.mode === "value") throw new UnsupportedFeature("merge with value input");
      const node = net.node(method, at);
      const out = net.channel(node);
      const queues: Pending[][] = [[], []];
      let open = 2;
      const spread = (v: Value): Value[] => (Array.isArray(v) ? [...v] : [v]);
      const operator = {
        node,
        onNext(port: number, value: Value, item: number) {
          queues[port]!.push({ value, item });
          while (queues[0]!.length > 0 && queues[1]!.length > 0) {
            const l = queues[0]!.shift()!;
            const r = queues[1]!.shift()!;
            out.emit([...spread(l.value), ...spread(r.value)], [l.item, r.item]);
          }
        },
        onComplete() {
          if (--open > 0) return;
          for (const queue of queues) for (const p of queue) net.discard(node, p.item, "merge-unmatched");
          out.close();
        },
      };
      net.subscribe(source, operator, 0);
      net.subscribe(other, operator, 1);
      return out;
    }
    case "splitText": {
      // Lines keep their end of line, which a last line without one gets too; `by` groups lines, `limit` stops after that many lines (probed).
      const options = new Map(named);
      const by = options.get("by") ?? 1;
      const limit = options.get("limit") ?? null;
      options.delete("by");
      options.delete("limit");
      if (options.size > 0) throw new UnsupportedFeature(`Options of \`splitText\` (${[...options.keys()].join(", ")})`);
      if (typeof by !== "number" || by < 1 || (limit !== null && (typeof limit !== "number" || limit < 1))) throw new UnsupportedFeature("`splitText` with a `by` or a `limit` that is not a positive integer");
      const closure = optionalClosure(method, args, 1);
      return simpleOperator(net, source, method, at, (value, item, out) => {
        if (!(value instanceof NfPath)) throw new UnsupportedFeature(`\`splitText\` on a ${typeName(value)}`);
        const lines = ctx.fs.read(value).split(/\r\n|\r|\n/);
        if (lines.at(-1) === "") lines.pop();
        const kept = (limit === null ? lines : lines.slice(0, limit as number)).map((l) => `${l}\n`);
        if (kept.length === 0) net.discard(out.node, item, "split-empty");
        for (let i = 0; i < kept.length; i += by as number) {
          const chunk = kept.slice(i, i + (by as number)).join("");
          const result = closure === null ? chunk : ctx.call(closure, [chunk]);
          if (result === null) throw new UnsupportedFeature("`splitText` with a closure that returns null");
          out.emit(result, [item]);
        }
      });
    }
    case "toSortedList": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1, 2);
      return atEnd(ctx, source, method, at, (pending) => {
        const values = pending.map((p) => p.value);
        // Lists sort by size first, then element by element (conformance case sort-lists).
        if (closure === null && values.length > 0 && values.every((v) => Array.isArray(v))) return [...values].sort(compareLists(method));
        return [...values].sort(comparison(method, ctx, closure, values));
      });
    }
    case "sum": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1);
      return atEnd(ctx, source, method, at, (pending) => {
        const values = pending.map((p) => (closure === null ? p.value : ctx.call(closure, [p.value])));
        // An empty input gives null, probed.
        if (values.length === 0) return null;
        if (!values.every((v) => typeof v === "number")) throw new UnsupportedFeature("`sum` of values that are not all integers");
        return integer((values as number[]).reduce((a, b) => a + b, 0));
      });
    }
    case "min":
    case "max": {
      noNamed(method, named);
      const closure = optionalClosure(method, args, 1, 2);
      return atEnd(ctx, source, method, at, (pending) => {
        if (pending.length === 0) return null;
        const values = pending.map((p) => p.value);
        const compare = comparison(method, ctx, closure, values);
        let best: Value = values[0]!;
        for (const v of values.slice(1)) if (method === "max" ? compare(v, best) > 0 : compare(v, best) < 0) best = v;
        return best;
      });
    }
    case "randomSample": {
      noNamed(method, named);
      if (args.length !== 2) throw new UnsupportedFeature("`randomSample` without a seed: the sample would change at every run; pass `randomSample(n, seed)`");
      const n = intArg(method, args[0]);
      const seed = intArg(method, args[1]);
      if (n < 0) throw new UnsupportedFeature("`randomSample` with a negative size");
      const rng = new JavaRandom(seed);
      const node = net.node(method, at);
      const out = net.channel(node);
      const reservoir: Pending[] = [];
      let counter = 0;
      net.subscribe(source, {
        node,
        onNext: (_port, value, item) => {
          counter++;
          if (counter <= n) reservoir.push({ value, item });
          else {
            const i = rng.nextInt(counter);
            if (i < n) {
              net.discard(node, reservoir[i]!.item, "filter");
              reservoir[i] = { value, item };
            } else net.discard(node, item, "filter");
          }
        },
        onComplete: () => {
          if (counter <= n) rng.shuffle(reservoir);
          for (const p of reservoir) if (p.value !== null) out.emit(p.value, [p.item]);
          out.close();
        },
      });
      return out;
    }
    case "reduce": {
      noNamed(method, named);
      if (args.length !== 1 && args.length !== 2) throw new UnsupportedFeature(`\`reduce\` with ${args.length} arguments`);
      const closure = closureOf(method, args.at(-1), 2);
      const hasSeed = args.length === 2;
      return atEnd(ctx, source, method, at, (pending) => {
        let values = pending.map((p) => p.value);
        let acc: Value;
        if (hasSeed) acc = args[0]!;
        else {
          if (values.length === 0) throw new UnsupportedFeature("`reduce` of an empty channel without a seed");
          acc = values[0]!;
          values = values.slice(1);
        }
        for (const v of values) acc = ctx.call(closure, [acc, v]);
        return acc;
      });
    }
    case "subscribe": {
      noNamed(method, named);
      if (args.length !== 1) throw new UnsupportedFeature(`\`subscribe\` with ${args.length} arguments`);
      const closure = closureOf(method, args[0], 1);
      return simpleOperator(net, source, method, at, (value, item, out) => {
        ctx.call(closure, [value]);
        out.emit(value, [item]);
      });
    }
    default:
      return undefined;
  }
}

/** `tap`: the input passes on unchanged, and a second channel receives a copy of every item. */
export function tap(ctx: OperatorContext, source: Channel, at: Position | null): { out: Channel; copy: Channel } {
  if (source.mode === "value") throw new UnsupportedFeature("tap on a value channel");
  const node = ctx.network.node("tap", at);
  const out = ctx.network.channel(node, 0);
  const copy = ctx.network.channel(node, 1);
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => {
      out.emit(value, [item]);
      copy.emit(value, [item]);
    },
    onComplete: () => {
      out.close();
      copy.close();
    },
  });
  return { out, copy };
}
