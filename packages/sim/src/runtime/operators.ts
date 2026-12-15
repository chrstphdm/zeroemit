/**
 * Channel factories and operators of the simulator, each ported from its
 * Nextflow 26.10.7 source (modules/nextflow/.../extension, splitter) and
 * checked by a case in conformance/cases/.
 */
import type { Position } from "../ast/nodes.js";
import { Channel, ChannelOut, requireChannel, simpleOperator, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Bag, Closure, Range, equals, format, formatView, toBag, hashKey, NfPath, truth, typeName, type GMap, type Value } from "./values.js";
import { compareNum, isNum } from "./numbers.js";
import { NfSet } from "./sets.js";
import { Pattern, fullMatch } from "./regex.js";
import { TypeToken, instanceOf } from "./types.js";
import { moreOperator } from "./operators-more.js";
import { globToRegex, type FromPathOptions, type VirtualFs } from "./vfs.js";

export interface OperatorContext {
  network: Network;
  fs: VirtualFs;
  /** Prints a line produced by `view`; returns its exact range in the standard output. */
  view: (line: string) => { stdout: number; count: number };
  call: (closure: Closure, args: Value[]) => Value;
}

export type Named = Map<string, Value>;

function noOptions(name: string, named: Named): void {
  if (named.size > 0) throw new UnsupportedFeature(`Options of \`${name}\` (${[...named.keys()].join(", ")})`);
}

function closureArg(name: string, args: Value[], optional = false): Closure | null {
  if (args.length === 0 && optional) return null;
  const closure = args[0];
  if (args.length !== 1 || !(closure instanceof Closure)) {
    throw new UnsupportedFeature(`\`${name}\` without a closure as its only argument`);
  }
  return closure;
}

const FROM_PATH_OPTIONS = ["type", "followLinks", "hidden", "maxDepth", "checkIfExists", "glob", "relative"];

/** Reads the options of `channel.fromPath`, with the errors of the real operator for a wrong name or value. */
function fromPathOptions(named: Named): FromPathOptions {
  const options: { type?: "file" | "dir" | "any"; hidden?: boolean; maxDepth?: number; checkIfExists?: boolean } = {};
  for (const [key, value] of named) {
    if (!FROM_PATH_OPTIONS.includes(key)) {
      throw new ScriptError(`Unknown argument '${key}' for operator 'path' -- Possible arguments: ${FROM_PATH_OPTIONS.join(", ")}`);
    }
    if (key === "type") {
      if (value !== "file" && value !== "dir" && value !== "any") {
        throw new ScriptError(`Value '${format(value)}' cannot be used in in parameter 'type' for operator 'path' -- Possible values: file, dir, any`);
      }
      options.type = value;
    } else if (key === "hidden") {
      if (typeof value !== "boolean") {
        throw new ScriptError(`Value '${format(value)}' cannot be used in in parameter 'hidden' for operator 'path' -- Value don't match: class java.lang.Boolean`);
      }
      options.hidden = value;
    } else if (key === "checkIfExists") {
      if (typeof value !== "boolean") {
        throw new ScriptError(`Value '${format(value)}' cannot be used in in parameter 'checkIfExists' for operator 'path' -- Value don't match: class java.lang.Boolean`);
      }
      options.checkIfExists = value;
    } else if (key === "maxDepth") {
      if (typeof value !== "number" || !Number.isInteger(value)) {
        throw new ScriptError(`Value '${format(value)}' cannot be used in in parameter 'maxDepth' for operator 'path' -- Value don't match: class java.lang.Integer`);
      }
      // A negative depth finds nothing, like in Nextflow.
      options.maxDepth = value;
    } else {
      throw new UnsupportedFeature(`The option \`${key}\` of \`channel.fromPath\``);
    }
  }
  return options;
}

// -- factories ------------------------------------------------------------------

export function channelFactory(ctx: OperatorContext, method: string, named: Named, args: Value[], at: Position | null = null): Channel {
  switch (method) {
    case "value":
      noOptions("channel.value",named);
      if(args.length!==1||args[0]===null)throw new UnsupportedFeature("channel.value requires one non-null value");
      return ctx.network.source("value",at,()=>args,"value");
    case "empty":
      noOptions("channel.empty", named);
      if (args.length > 0) throw new UnsupportedFeature("`channel.empty` with arguments");
      return ctx.network.source("empty", at, () => []);
    case "of":
      noOptions("channel.of", named);
      // A range among the arguments is spread, a list is not (conformance case ranges).
      return ctx.network.source("of", at, () => args.flatMap((a) => (a instanceof Range ? [...a] : [a])));
    case "fromPath": {
      const options = fromPathOptions(named);
      const arg = args[0];
      const patterns = Array.isArray(arg) ? arg : [arg];
      if (args.length !== 1 || !patterns.every((p) => typeof p === "string")) {
        throw new UnsupportedFeature("`channel.fromPath` with an argument that is not a string or a list of strings");
      }
      if (patterns.length === 0) throw new ScriptError("Missing `fromPath` parameter", at);
      return ctx.network.source("fromPath", at, () => patterns.flatMap((p) => ctx.fs.matchWith(p as string, options)));
    }
    case "fromList": {
      noOptions("channel.fromList", named);
      const list = args[0];
      if (args.length !== 1 || !Array.isArray(list)) throw new UnsupportedFeature("`channel.fromList` with an argument that is not a single list");
      return ctx.network.source("fromList", at, () => [...list]);
    }
    case "fromFilePairs": {
      let flat = false;
      let size = 2;
      for (const [key, value] of named) {
        if (key === "flat" && typeof value === "boolean") flat = value;
        else if (key === "size" && (value === 1 || value === 2)) size = value;
        else throw new UnsupportedFeature(`The \`channel.fromFilePairs\` option ${key}: ${format(value)}`);
      }
      const pattern = args[0];
      if (args.length !== 1 || typeof pattern !== "string") {
        throw new UnsupportedFeature("`channel.fromFilePairs` with an argument that is not a single string");
      }
      return ctx.network.source("fromFilePairs", at, () => filePairs(ctx.fs, pattern, size, flat));
    }
    default:
      throw new UnsupportedFeature(`\`channel.${method}\``);
  }
}

// -- operators --------------------------------------------------------------------

/** Operators whose result is a value channel whatever their source (probed with a process input: it is reused by every task). */
const SINGLE_VALUE = new Set(["toList", "collect", "count", "sum", "min", "max", "last", "toSortedList", "first", "reduce"]);
/** Operators that keep working on a value channel; `flatMap` and `flatten` then give a queue channel, the others a value channel (conformance case value-channels). */
const ON_VALUE = new Set(["first", "map", "view", "filter", "toList", "collect", "count", "sum", "unique", "last", "toSortedList", "ifEmpty", "flatMap", "flatten", "subscribe", "combine"]);
const QUEUE_FROM_VALUE = new Set(["flatMap", "flatten"]);
/** Operators that set the mode of their result themselves: `combine` gives a value channel only when both sides are values (conformance case combine-value-csv-options). */
const OWN_MODE = new Set(["combine"]);

export function channelOperator(ctx: OperatorContext, source: Channel, method: string, named: Named, args: Value[], at: Position | null = null): Channel {
  if (source.mode === "value" && !ON_VALUE.has(method)) {
    throw new UnsupportedFeature(`Operator \`${method}\` on a value channel (${["reduce", "take", "max", "min", "distinct"].includes(method) ? "Nextflow itself refuses it or waits for it forever" : "not checked against Nextflow yet"})`);
  }
  const result = channelOperatorOn(ctx, source, method, named, args, at);
  if (result.mode === "queue" && SINGLE_VALUE.has(method)) result.mode = "value";
  else if (source.mode === "value" && !QUEUE_FROM_VALUE.has(method) && !OWN_MODE.has(method)) result.mode = "value";
  return result;
}

function channelOperatorOn(ctx: OperatorContext, source: Channel, method: string, named: Named, args: Value[], at: Position | null): Channel {
  const more = moreOperator(ctx, source, method, named, args, at);
  if (more !== undefined) return more;
  switch (method) {
    case "first": {
      noOptions(method,named);
      if(args.length)throw new UnsupportedFeature("first with arguments");
      const node=ctx.network.node("first",at),out=ctx.network.channel(node,0,"value");
      let seen=false;
      ctx.network.subscribe(source,{node,onNext:(_port,value,item)=>{
        if(!seen){seen=true;out.emit(value,[item]);}
      },onComplete:()=>out.close()});
      return out;
    }
    case "map": {
      noOptions(method, named);
      const closure = closureArg(method, args)!;
      // MapOp: a null result is not emitted (conformance case map-null).
      return simpleOperator(ctx.network, source, method, at, (value, item, out) => {
        const result = ctx.call(closure, [value]);
        if (result !== null) out.emit(result, [item]);
        else ctx.network.discard(out.node, item, "map-null");
      });
    }
    case "flatten": {
      noOptions(method,named);
      if(args.length)throw new UnsupportedFeature("flatten with arguments");
      return simpleOperator(ctx.network,source,method,at,(value,item,out)=>{
        const emit=(v:Value):void=>{if(Array.isArray(v)||v instanceof NfSet){for(const member of v instanceof NfSet?v.items:v)emit(member);}else out.emit(v,[item]);};
        emit(value);
      });
    }
    case "filter": {
      noOptions(method, named);
      // A closure, a `~/regex/` (the whole text must match), a type (`Integer`) or a plain value (equality), as a `switch` case does.
      const only = args.length === 1 ? args[0]! : null;
      const test: (value: Value) => boolean =
        only instanceof Pattern
          ? (value) => {
              if (typeof value !== "string") throw new UnsupportedFeature(`\`filter\` with a regular expression on a ${typeName(value)}`);
              return fullMatch(value, only.source, "filter");
            }
          : only instanceof TypeToken
            ? (value) => instanceOf(value, only.name)
            : typeof only === "string" || typeof only === "number" || typeof only === "boolean"
              ? (value) => equals(value, only)
              : (() => {
                  const closure = closureArg(method, args)!;
                  return (value: Value) => truth(ctx.call(closure, [value]));
                })();
      return simpleOperator(ctx.network, source, method, at, (value, item, out) => {
        if (test(value)) out.emit(value, [item]);
        else ctx.network.discard(out.node, item, "filter");
      });
    }
    case "view": {
      noOptions(method, named);
      const closure = closureArg(method, args, true);
      return simpleOperator(ctx.network, source, method, at, (value, item, out) => {
        const printed = ctx.view(formatView(closure === null ? value : ctx.call(closure, [value])));
        ctx.network.tracer.view(out.node, item, printed.stdout, printed.count);
        out.emit(value, [item]);
      });
    }
    case "mix": {
      noOptions(method, named);
      if (args.length === 0) throw new UnsupportedFeature("`mix` without a channel argument");
      const channels=[source,...args.map(a=>requireChannel(a,"mix"))];
      if(channels.some(c=>c.mode==="value"))throw new UnsupportedFeature("mix with value input");
      return mix(ctx,channels,at);
    }
    case "splitCsv":
      if (args.length > 0) throw new UnsupportedFeature("`splitCsv` with positional arguments");
      return splitCsv(ctx, source, named, at);
    case "join": {
      const right = args[0];
      if (args.length !== 1) throw new UnsupportedFeature("`join` without exactly one channel argument");
      if (right instanceof Channel && right.mode==="value")throw new UnsupportedFeature("join with value input");
      if (!(right instanceof Channel)) throw new ScriptError("Invalid operator `join` argument -- it must be a channel type");
      return join(ctx, source, right, joinOptions(named, at), at);
    }
    case "groupTuple":
      if (args.length > 0) throw new UnsupportedFeature("`groupTuple` with arguments");
      return groupTuple(ctx, source, groupTupleOptions(ctx, named, at), at);
    case "combine": {
      const right = args[0];
      if (args.length === 1 && Array.isArray(right)) {
        // A list pairs every item with each of its elements (conformance case combine-value-list).
        if (named.size > 0) throw new UnsupportedFeature("`combine` with a list and options");
        if (source.mode === "value") throw new UnsupportedFeature("`combine` of a value channel with a list");
        return simpleOperator(ctx.network, source, "combine", at, (value, item, out) => {
          const spread = (v: Value): Value[] => (Array.isArray(v) ? [...v] : [v]);
          for (const each of right) {
            const result = [...spread(value), ...spread(each)];
            out.emit(result.length === 1 ? result[0]! : result, [item]);
          }
        });
      }
      if (args.length !== 1 || !(right instanceof Channel)) throw new UnsupportedFeature("`combine` without exactly one channel or list argument");
      return combine(ctx, source, right, combineBy(named, at), at);
    }
    case "collect":
      return gather(ctx, source, "collect", at, collectOptions(ctx, named, args, at));
    case "toList":
      noOptions(method, named);
      if (args.length > 0) throw new UnsupportedFeature("`toList` with arguments");
      return gather(ctx, source, "toList", at);
    default:
      throw new UnsupportedFeature(`Operator \`${method}\``);
  }
}

export interface BranchChoice {
  /** Index of the chosen label. */
  choice: number;
  value: Value;
}

/**
 * `branch` (BranchOp): one output per label, in the order of the labels;
 * each item goes to the first label whose condition holds, or nowhere
 * (conformance case branch-basic). The criteria come from the interpreter,
 * which rewrites the labelled closure as the strict parser does.
 */
export function branch(
  ctx: OperatorContext,
  source: Channel,
  labels: string[],
  choose: (value: Value) => BranchChoice | null,
  at: Position | null,
): ChannelOut {
  const node = ctx.network.node("branch", at);
  const outs = labels.map((_, i) => ctx.network.channel(node, i, source.mode));
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => {
      const chosen = choose(value);
      if (chosen === null) ctx.network.discard(node, item, "branch-none");
      else outs[chosen.choice]!.emit(chosen.value, [item]);
    },
    onComplete: () => outs.forEach((out) => out.close()),
  });
  return new ChannelOut(new Map(labels.map((label, i) => [label, outs[i]!])));
}

interface GroupTupleOptions {
  by: number[];
  size: number | null;
  remainder: boolean;
  sort: ((a: Value, b: Value) => number) | null;
}

const optionError = (name: string, key: string, value: Value, expected: string, at: Position | null): ScriptError =>
  new ScriptError(`Value '${format(value)}' cannot be used in in parameter '${key}' for operator '${name}' -- ${expected}`, at);

/** The natural order Java gives numbers, strings and booleans; anything else is not probed. */
function naturalOrder(a: Value, b: Value): number {
  if (isNum(a) && isNum(b)) return compareNum(a, b);
  if (typeof a === "string" && typeof b === "string") return a === b ? 0 : a < b ? -1 : 1;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  throw new UnsupportedFeature(`A \`sort\` option on ${typeName(a)} and ${typeName(b)} values: only numbers, strings or booleans of one kind`);
}

/** A `sort` closure: two parameters compare, one parameter gives the key to compare naturally (probed). */
function closureOrder(ctx: OperatorContext, name: string, closure: Closure, at: Position | null): (a: Value, b: Value) => number {
  if (closure.paramCount === 2) {
    return (a, b) => {
      const order = ctx.call(closure, [a, b]);
      if (typeof order !== "number") throw new UnsupportedFeature(`\`${name}\` with a \`sort\` comparator that does not return an integer`, at);
      return order;
    };
  }
  if (closure.paramCount === 1) return (a, b) => naturalOrder(ctx.call(closure, [a]), ctx.call(closure, [b]));
  throw new UnsupportedFeature(`\`${name}\` with a \`sort\` closure of this many parameters`, at);
}

/** The options of `groupTuple`, checked as Nextflow does (conformance case group-tuple-options). */
function groupTupleOptions(ctx: OperatorContext, named: Named, at: Position | null): GroupTupleOptions {
  const options: GroupTupleOptions = { by: [0], size: null, remainder: false, sort: null };
  for (const [key, value] of named) {
    switch (key) {
      case "by": {
        const positions = Array.isArray(value) ? value : [value];
        if (!positions.every((p) => typeof p === "number") || (Array.isArray(value) && positions.length === 0)) {
          throw optionError("groupTuple", key, value, "Possible values: class java.lang.Integer, interface java.util.List", at);
        }
        if (positions.some((p) => (p as number) < 0)) throw new UnsupportedFeature("`groupTuple` with a negative `by`", at);
        options.by = [...new Set(positions as number[])];
        break;
      }
      case "size":
        if (typeof value !== "number") throw optionError("groupTuple", key, value, "Value don't match: class java.lang.Integer", at);
        options.size = value > 0 ? value : null;
        break;
      case "remainder":
        if (typeof value !== "boolean") throw optionError("groupTuple", key, value, "Value don't match: class java.lang.Boolean", at);
        options.remainder = value;
        break;
      case "sort":
        if (value === false) throw new ScriptError("Not a valid sort argument: false", at);
        if (value === true || value === "natural") options.sort = naturalOrder;
        else if (value === "hash" || value === "deep") throw new UnsupportedFeature(`\`groupTuple\` with \`sort: '${value}'\`: it orders by hash codes the simulator does not reproduce`, at);
        else if (value instanceof Closure) {
          options.sort = closureOrder(ctx, "groupTuple", value, at);
        } else {
          throw optionError("groupTuple", key, value, "Possible values: class java.lang.Boolean, true, natural, deep, hash, class groovy.lang.Closure, interface java.util.Comparator", at);
        }
        break;
      default:
        throw new ScriptError(`Unknown argument '${key}' for operator 'groupTuple' -- Possible arguments: by, sort, size, remainder`, at);
    }
  }
  return options;
}

/**
 * `multiMap` (MultiMapOp): one output per label; every item goes to every
 * output, each through the expression of its label (conformance case
 * multi-map). A `null` result is emitted like any other value.
 */
export function multiMap(
  ctx: OperatorContext,
  source: Channel,
  labels: string[],
  project: (value: Value) => Value[],
  at: Position | null,
): ChannelOut {
  if (source.mode === "value") throw new UnsupportedFeature("multiMap on value channel");
  const node = ctx.network.node("multiMap", at);
  const outs = labels.map((_, i) => ctx.network.channel(node, i));
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => {
      const results = project(value);
      outs.forEach((out, i) => out.emit(results[i]!, [item]));
    },
    onComplete: () => outs.forEach((out) => out.close()),
  });
  return new ChannelOut(new Map(labels.map((label, i) => [label, outs[i]!])));
}

/**
 * `groupTuple` (GroupTupleOp): the items of a key gather; a key position keeps
 * its value, each other position becomes the list of its values, in arrival
 * order. The groups leave when the input is done, in the order their key first
 * came, or as soon as `size` items are in (what stays short is dropped, or
 * emitted with `remainder`); `sort` orders each list on its own (conformance
 * cases group-tuple, group-tuple-shapes, group-tuple-options).
 */
function groupTuple(ctx: OperatorContext, source: Channel, options: GroupTupleOptions, at: Position | null): Channel {
  const node = ctx.network.node("groupTuple", at);
  const out = ctx.network.channel(node);
  const groups = new Map<string, { keys: Value[]; lists: Bag[]; items: number[]; count: number; width: number }>();
  const emit = (group: { keys: Value[]; lists: Bag[]; items: number[]; width: number }): void => {
    let next = 0;
    let listIndex = 0;
    const result: Value[] = [];
    for (let i = 0; i < group.width; i++) {
      if (options.by.includes(i)) result.push(group.keys[next++]!);
      else {
        const list = group.lists[listIndex++]!;
        if (options.sort !== null) {
          const sorted = [...list].sort(options.sort);
          list.length = 0;
          list.push(...sorted);
        }
        result.push(list);
      }
    }
    out.emit(result, group.items);
  };
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => {
      if (!Array.isArray(value)) throw new UnsupportedFeature(`\`groupTuple\` on a ${typeName(value)}`);
      if (value.length < 2) throw new UnsupportedFeature("`groupTuple` on a tuple of fewer than two elements");
      if (options.by.some((i) => i >= value.length)) throw new UnsupportedFeature(`\`groupTuple\` with a \`by\` position beyond the ${value.length} elements of ${format(value)}`, at);
      const keys = options.by.map((i) => value[i]!);
      const hash = hashKey(keys);
      let group = groups.get(hash);
      if (group === undefined) groups.set(hash, (group = { keys, lists: [], items: [], count: 0, width: value.length }));
      if (group.width !== value.length) throw new UnsupportedFeature("`groupTuple` on tuples of different sizes");
      value.forEach((v, i) => {
        if (!options.by.includes(i)) (group!.lists[i - options.by.filter((b) => b < i).length] ??= new Bag()).push(v);
      });
      group.items.push(item);
      group.count++;
      if (options.size !== null && group.count === options.size) {
        groups.delete(hash);
        emit(group);
      }
    },
    onComplete: () => {
      for (const group of groups.values()) {
        if (options.size === null || options.remainder) emit(group);
        else for (const item of group.items) ctx.network.discard(node, item, "group-incomplete");
      }
      out.close();
    },
  });
  return out;
}

/** The options of `combine`: `by` (an integer or a list of them), checked as Nextflow does (conformance case combine-by). */
function combineBy(named: Named, at: Position | null): number[] | null {
  let by: number[] | null = null;
  for (const [key, value] of named) {
    if (key === "by") {
      const positions = Array.isArray(value) ? value : [value];
      if (!positions.every((p) => typeof p === "number") || (Array.isArray(value) && positions.length === 0)) {
        throw optionError("combine", key, value, "Possible values: interface java.util.List, class java.lang.Integer", at);
      }
      if (positions.some((p) => (p as number) < 0)) throw new UnsupportedFeature("`combine` with a negative `by`", at);
      by = [...new Set(positions as number[])];
    } else if (key === "flat") {
      throw new UnsupportedFeature("The `combine` option flat", at);
    } else {
      throw new ScriptError(`Unknown argument '${key}' for operator 'combine' -- Possible arguments: flat, by`, at);
    }
  }
  return by;
}

/**
 * `combine` (CombineOp): each item, as it comes, pairs with every item already
 * received on the other side; lists are spread into the result, `[left...,
 * right...]` (conformance case combine). With `by`, only items with the same
 * key pair, and the result is `[key..., left rest..., right rest...]`, like
 * `join` (conformance case combine-by).
 */
function combine(ctx: OperatorContext, left: Channel, right: Channel, by: number[] | null, at: Position | null): Channel {
  const node = ctx.network.node("combine", at);
  const out = ctx.network.channel(node, 0, left.mode === "value" && right.mode === "value" ? "value" : "queue");
  const seen: { value: Value; item: number; hash: string; keys: Value[]; rest: Value[]; paired: boolean }[][] = [[], []];
  let open = 2;
  const spread = (v: Value): Value[] => (Array.isArray(v) ? [...v] : [v]);
  const operator = {
    node,
    onNext(port: number, value: Value, item: number) {
      const list = spread(value);
      if (by !== null && by.some((i) => i >= list.length)) {
        throw new UnsupportedFeature(`\`combine\` with a \`by\` position beyond the ${list.length} element(s) of ${format(value)}`, at);
      }
      const keys = by === null ? [] : by.map((i) => list[i]!);
      const rest = by === null ? list : list.filter((_, i) => !by.includes(i));
      const me = { value, item, hash: hashKey(keys), keys, rest, paired: false };
      for (const other of seen[1 - port]!) {
        if (other.hash !== me.hash) continue;
        me.paired = other.paired = true;
        const [l, r] = port === 0 ? [me, other] : [other, me];
        const result = [...me.keys, ...l.rest, ...r.rest];
        out.emit(result.length === 1 ? result[0]! : result, port === 0 ? [item, other.item] : [other.item, item]);
      }
      seen[port]!.push(me);
    },
    onComplete() {
      if (--open > 0) return;
      for (const side of seen) for (const pending of side) if (!pending.paired) ctx.network.discard(node, pending.item, "combine-unmatched");
      out.close();
    },
  };
  ctx.network.subscribe(left, operator, 0);
  ctx.network.subscribe(right, operator, 1);
  return out;
}

/**
 * `collect` (CollectOp) and `toList` (ToListOp): one item when the input is
 * done. `collect` spreads list items one level, gives a bag (which `view`
 * prints quoted) and emits nothing for an empty input; `toList` keeps the
 * items as they are and emits `[]` for an empty input (conformance cases
 * collect-to-list, collect-display).
 */
interface CollectOptions {
  flat: boolean;
  sort: ((a: Value, b: Value) => number) | null;
  closure: Closure | null;
}

/** The options and the closure of `collect`, checked as Nextflow does (conformance case collect-options). */
function collectOptions(ctx: OperatorContext, named: Named, args: Value[], at: Position | null): CollectOptions {
  const options: CollectOptions = { flat: true, sort: null, closure: null };
  if (args.length > 1) throw new UnsupportedFeature(`\`collect\` with ${args.length} arguments`, at);
  if (args.length === 1) {
    const closure = args[0];
    if (!(closure instanceof Closure)) throw new UnsupportedFeature("`collect` with an argument that is not a closure", at);
    if (closure.paramCount !== 1) throw new UnsupportedFeature("`collect` with a closure that does not take exactly one parameter", at);
    options.closure = closure;
  }
  for (const [key, value] of named) {
    switch (key) {
      case "flat":
        if (typeof value !== "boolean") throw optionError("collect", key, value, "Value don't match: class java.lang.Boolean", at);
        options.flat = value;
        break;
      case "sort":
        if (value === true) options.sort = naturalOrder;
        else if (value === false) options.sort = null;
        else if (value instanceof Closure) options.sort = closureOrder(ctx, "collect", value, at);
        else throw optionError("collect", key, value, "Possible values: class java.lang.Boolean, interface java.util.Comparator, class groovy.lang.Closure", at);
        break;
      default:
        throw new ScriptError(`Unknown argument '${key}' for operator 'collect' -- Possible arguments: flat, sort`, at);
    }
  }
  return options;
}

function gather(ctx: OperatorContext, source: Channel, kind: "collect" | "toList", at: Position | null, collect?: CollectOptions): Channel {
  const node = ctx.network.node(kind, at);
  const out = ctx.network.channel(node);
  const values: Value[] = [];
  const items: number[] = [];
  ctx.network.subscribe(source, {
    node,
    onNext: (_port, value, item) => {
      const mapped = collect?.closure ? ctx.call(collect.closure, [value]) : value;
      if (kind === "collect" && collect?.flat !== false && Array.isArray(mapped)) values.push(...mapped);
      else values.push(mapped);
      items.push(item);
    },
    onComplete: () => {
      if (kind === "toList") out.emit(values, items);
      else if (values.length > 0) out.emit(toBag(collect?.sort ? [...values].sort(collect.sort) : values), items);
      out.close();
    },
  });
  return out;
}

/**
 * `mix` (MixOp): every item of every source, as it arrives; the order within
 * a source is kept, the interleaving is not (conformance case mix). Closes
 * when all sources are done.
 */
function mix(ctx: OperatorContext, sources: Channel[], at: Position | null): Channel {
  const node = ctx.network.node("mix", at);
  const out = ctx.network.channel(node);
  let open = sources.length;
  const operator = {
    node,
    onNext: (_port: number, value: Value, item: number) => void out.emit(value, [item]),
    onComplete: () => {
      if (--open === 0) out.close();
    },
  };
  sources.forEach((s, port) => ctx.network.subscribe(s, operator, port));
  return out;
}

/**
 * `channel.fromFilePairs` with its default options (size 2): the files the
 * glob matches, grouped by the prefix Nextflow's readPrefix gives them (the
 * name up to the end of the last `*` or `?`, without trailing `-`, `_` or
 * `.`), each pair sorted by name. A file without its mate is dropped
 * (conformance case from-file-pairs).
 */
function filePairs(fs: VirtualFs, pattern: string, size = 2, flat = false): Value[] {
  let namePattern = pattern.slice(pattern.lastIndexOf("/") + 1);
  if (!/[*?]/.test(namePattern)) namePattern = `*${namePattern}`;
  const regex = new RegExp(`^${globToRegex(namePattern, true)}$`, "d");
  const groups = new Map<string, NfPath[]>();
  const out: Value[] = [];
  for (const path of fs.match(pattern)) {
    const name = path.path.slice(path.path.lastIndexOf("/") + 1);
    const m = regex.exec(name);
    const end = m?.indices?.at(-1)?.[1];
    if (m === null || end === undefined) continue;
    const key = name.slice(0, end).replace(/[-_.]+$/, "");
    // `size: 1` takes every file on its own, under its prefix (conformance case from-file-pairs-options).
    if (size === 1) out.push(flat ? [key, path] : [key, [path]]);
    else groups.set(key, [...(groups.get(key) ?? []), path]);
  }
  for (const [key, files] of groups) {
    if (files.length > 2) throw new UnsupportedFeature(`\`channel.fromFilePairs\` with more than two files for '${key}'`);
    if (files.length < 2) continue;
    const pair = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    out.push(flat ? [key, ...pair] : [key, pair]);
  }
  return out;
}

interface JoinOptions {
  remainder: boolean;
  by: number[];
  failOnMismatch: boolean;
  failOnDuplicate: boolean;
}

/** The options of `join`, checked as Nextflow does (conformance case join-options). */
function joinOptions(named: Named, at: Position | null): JoinOptions {
  const options: JoinOptions = { remainder: false, by: [0], failOnMismatch: false, failOnDuplicate: false };
  for (const [key, value] of named) {
    switch (key) {
      case "remainder":
      case "failOnMismatch":
      case "failOnDuplicate":
        if (typeof value !== "boolean") {
          throw new ScriptError(`Value '${format(value)}' cannot be used in in parameter '${key}' for operator 'join' -- Value don't match: class java.lang.Boolean`, at);
        }
        options[key] = value;
        break;
      case "by": {
        const positions = Array.isArray(value) ? value : [value];
        if (positions.length === 0 || positions.some((p) => typeof p !== "number" || p < 0)) {
          throw new UnsupportedFeature("`join` with a `by` that is not a non-negative integer or a list of them", at);
        }
        options.by = [...new Set(positions as number[])];
        break;
      }
      default:
        throw new ScriptError(`Unknown argument '${key}' for operator 'join' -- Possible arguments: remainder, by, failOnMismatch, failOnDuplicate`, at);
    }
  }
  if (options.remainder && named.get("failOnMismatch") === true) {
    throw new ScriptError("Conflicting join operator options `remainder` and `failOnMismatch`", at);
  }
  return options;
}

/**
 * `join` (JoinOp): items are buffered by key and by side; when both sides hold
 * an item for a key, the first of each is emitted as `[key, left values...,
 * right values...]`. Unmatched items are dropped, emitted when both inputs are
 * done (`remainder`) or an error (`failOnMismatch`). `by` picks the positions
 * of the key. A missing side is one `null`, and none when that side's items do
 * not all carry values (probed, conformance case join-options).
 */
function join(ctx: OperatorContext, left: Channel, right: Channel, options: JoinOptions, at: Position | null): Channel {
  const node = ctx.network.node("join", at);
  const out = ctx.network.channel(node);
  // key -> side -> pending value lists, with their trace items
  const buffer = new Map<string, { keys: Value[]; values: Value[]; item: number }[][]>();
  const seen: Set<string>[] = [new Set(), new Set()];
  const valued = [true, true];
  let open = 2;
  const emit = (result: Value[], items: number[]): void => {
    out.emit(result.length === 1 ? result[0]! : result, items);
  };
  const operator = {
    node,
    onNext(port: number, item: Value, id: number) {
      const list = Array.isArray(item) ? item : [item];
      if (options.by.some((i) => i >= list.length)) {
        throw new UnsupportedFeature(`\`join\` with a \`by\` position beyond the ${list.length} element(s) of ${format(item)}`, at);
      }
      const keys = options.by.map((i) => list[i]!);
      const values = list.filter((_, i) => !options.by.includes(i));
      if (values.length === 0) valued[port] = false;
      const hash = hashKey(keys);
      if (options.failOnDuplicate) {
        if (seen[port]!.has(hash)) {
          throw new ScriptError(`Detected join operation duplicate emission on ${port === 0 ? "left" : "right"} channel -- offending element: key=${keys.map(format).join(",")}; value=${values.map(format).join(",")}`, at);
        }
        seen[port]!.add(hash);
      }
      let sides = buffer.get(hash);
      if (sides === undefined) buffer.set(hash, (sides = [[], []]));
      sides[port]!.push({ keys, values, item: id });
      if (sides[0]!.length === 0 || sides[1]!.length === 0) return;
      // addToList spreads each list into the result
      const l = sides[0]!.shift()!;
      const r = sides[1]!.shift()!;
      emit([...keys, ...l.values, ...r.values], [l.item, r.item]);
    },
    onComplete() {
      if (--open > 0) return;
      const rest = [...buffer.values()].flatMap((sides) => sides.flatMap((side, port) => side.map((pending) => ({ port, pending }))));
      if (options.failOnMismatch && rest.length > 0) {
        throw new ScriptError(`Join mismatch for the following entries: ${rest.map(({ pending }) => `key=${pending.keys.map(format).join(",")} values=[${pending.values.map(format).join(", ")}]`).join("; ")}`, at);
      }
      for (const { port, pending } of rest) {
        if (options.remainder) {
          const other = valued[1 - port]! ? [null] : [];
          emit(port === 0 ? [...pending.keys, ...pending.values, ...other] : [...pending.keys, ...other, ...pending.values], [pending.item]);
        } else {
          ctx.network.discard(node, pending.item, "join-unmatched");
        }
      }
      out.close();
    },
  };
  ctx.network.subscribe(left, operator, 0);
  ctx.network.subscribe(right, operator, 1);
  return out;
}

/** `splitCsv` (CsvSplitter, CsvParser) with the options `header: true` and `sep`. */
function splitCsv(ctx: OperatorContext, source: Channel, named: Named, at: Position | null): Channel {
  let header: boolean | string[] = false;
  let sep = ",";
  let skip = 0;
  let limit: number | null = null;
  for (const [key, value] of named) {
    if (key === "header" && typeof value === "boolean") header = value;
    else if (key === "header" && Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === "string")) header = value as string[];
    else if (key === "sep" && typeof value === "string" && value.length === 1) sep = value;
    else if (key === "skip" && typeof value === "number" && value >= 0) skip = value;
    else if (key === "limit" && typeof value === "number" && value >= 1) limit = value;
    else throw new UnsupportedFeature(`The \`splitCsv\` option ${key}: ${format(value)}`);
  }
  return simpleOperator(ctx.network, source, "splitCsv", at, (item, id, out) => {
    let rows = 0;
    if (!(item instanceof NfPath)) throw new UnsupportedFeature(`\`splitCsv\` on a ${typeName(item)}`);
    // BufferedReader.readLine: \n, \r and \r\n end a line; blank lines are skipped
    const lines = ctx.fs.read(item).split(/\r\n|\r|\n/);
    if (lines.at(-1) === "") lines.pop();
    let columns: string[] | null = Array.isArray(header) ? header : null;
    // `skip` drops the first lines of the file before the header is read (conformance case split-csv-options).
    let i = Math.min(skip, lines.length);
    if (header === true) {
      const first = lines[i++];
      if (first === undefined || first === "") throw new ScriptError("Missing 'header' in CSV file");
      columns = parseCsvLine(first, sep);
      if (columns.some((c) => c === "")) throw new ScriptError("Empty header columns are not allowed in CSV file");
    }
    for (; i < lines.length; i++) {
      const line = lines[i]!;
      if (line === "") continue;
      if (limit !== null && rows >= limit) break;
      const tokens = parseCsvLine(line, sep);
      rows++;
      if (columns === null) {
        out.emit(tokens, [id]);
      } else {
        const record: GMap = new Map();
        columns.forEach((column, c) => record.set(column, tokens[c] ?? null));
        out.emit(record, [id]);
      }
    }
    if (rows === 0) ctx.network.discard(out.node, id, "split-empty");
  });
}

/** CsvParser.parse without quote character: split on the separator, keeping empty fields. */
export function parseCsvLine(line: string, sep: string): string[] {
  return line.split(sep);
}
