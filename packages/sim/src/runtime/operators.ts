/**
 * Channel factories and operators of the simulator, each ported from its
 * Nextflow 26.10.7 source (modules/nextflow/.../extension, splitter) and
 * checked by a case in conformance/cases/.
 */
import type { Position } from "../ast/nodes.js";
import { Channel, requireChannel, simpleOperator, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Closure, format, hashKey, NfPath, truth, typeName, type GMap, type Value } from "./values.js";
import { globToRegex, type VirtualFs } from "./vfs.js";

export interface OperatorContext {
  network: Network;
  fs: VirtualFs;
  /** Prints a line produced by `view`; returns its rank in the standard output. */
  view: (line: string) => number;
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

// -- factories ------------------------------------------------------------------

export function channelFactory(ctx: OperatorContext, method: string, named: Named, args: Value[], at: Position | null = null): Channel {
  switch (method) {
    case "of":
      noOptions("channel.of", named);
      return ctx.network.source("of", at, () => args);
    case "fromPath": {
      noOptions("channel.fromPath", named);
      const pattern = args[0];
      if (args.length !== 1 || typeof pattern !== "string") {
        throw new UnsupportedFeature("`channel.fromPath` with an argument that is not a single string");
      }
      return ctx.network.source("fromPath", at, () => ctx.fs.match(pattern));
    }
    case "fromList": {
      noOptions("channel.fromList", named);
      const list = args[0];
      if (args.length !== 1 || !Array.isArray(list)) throw new UnsupportedFeature("`channel.fromList` with an argument that is not a single list");
      return ctx.network.source("fromList", at, () => [...list]);
    }
    case "fromFilePairs": {
      noOptions("channel.fromFilePairs", named);
      const pattern = args[0];
      if (args.length !== 1 || typeof pattern !== "string") {
        throw new UnsupportedFeature("`channel.fromFilePairs` with an argument that is not a single string");
      }
      return ctx.network.source("fromFilePairs", at, () => filePairs(ctx.fs, pattern));
    }
    default:
      throw new UnsupportedFeature(`\`channel.${method}\``);
  }
}

// -- operators --------------------------------------------------------------------

export function channelOperator(ctx: OperatorContext, source: Channel, method: string, named: Named, args: Value[], at: Position | null = null): Channel {
  switch (method) {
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
    case "filter": {
      noOptions(method, named);
      const closure = closureArg(method, args)!;
      return simpleOperator(ctx.network, source, method, at, (value, item, out) => {
        if (truth(ctx.call(closure, [value]))) out.emit(value, [item]);
        else ctx.network.discard(out.node, item, "filter");
      });
    }
    case "view": {
      noOptions(method, named);
      const closure = closureArg(method, args, true);
      return simpleOperator(ctx.network, source, method, at, (value, item, out) => {
        const stdout = ctx.view(format(closure === null ? value : ctx.call(closure, [value])));
        ctx.network.tracer.view(out.node, item, stdout);
        out.emit(value, [item]);
      });
    }
    case "mix": {
      noOptions(method, named);
      if (args.length === 0) throw new UnsupportedFeature("`mix` without a channel argument");
      return mix(ctx, [source, ...args.map((a) => requireChannel(a, "mix"))], at);
    }
    case "splitCsv":
      if (args.length > 0) throw new UnsupportedFeature("`splitCsv` with positional arguments");
      return splitCsv(ctx, source, named, at);
    case "join": {
      noOptions(method, named);
      const right = args[0];
      if (args.length !== 1) throw new UnsupportedFeature("`join` without exactly one channel argument");
      if (!(right instanceof Channel)) throw new ScriptError("Invalid operator `join` argument -- it must be a channel type");
      return join(ctx, source, right, at);
    }
    default:
      throw new UnsupportedFeature(`Operator \`${method}\``);
  }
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
function filePairs(fs: VirtualFs, pattern: string): Value[] {
  let namePattern = pattern.slice(pattern.lastIndexOf("/") + 1);
  if (!/[*?]/.test(namePattern)) namePattern = `*${namePattern}`;
  const regex = new RegExp(`^${globToRegex(namePattern, true)}$`, "d");
  const groups = new Map<string, NfPath[]>();
  for (const path of fs.match(pattern)) {
    const name = path.path.slice(path.path.lastIndexOf("/") + 1);
    const m = regex.exec(name);
    const end = m?.indices?.at(-1)?.[1];
    if (m === null || end === undefined) continue;
    const key = name.slice(0, end).replace(/[-_.]+$/, "");
    groups.set(key, [...(groups.get(key) ?? []), path]);
  }
  const out: Value[] = [];
  for (const [key, files] of groups) {
    if (files.length > 2) throw new UnsupportedFeature(`\`channel.fromFilePairs\` with more than two files for '${key}'`);
    if (files.length < 2) continue;
    out.push([key, [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))]);
  }
  return out;
}

/**
 * `join` without options (JoinOp): items are buffered by key and by side;
 * when both sides hold an item for a key, the first of each is emitted as
 * `[key, left values..., right values...]`. Unmatched items are dropped.
 */
function join(ctx: OperatorContext, left: Channel, right: Channel, at: Position | null): Channel {
  const node = ctx.network.node("join", at);
  const out = ctx.network.channel(node);
  // key -> side -> pending value lists, with their trace items
  const buffer = new Map<string, { values: Value[]; item: number }[][]>();
  let open = 2;
  const operator = {
    node,
    onNext(port: number, item: Value, id: number) {
      // DataflowHelper.makeKey with pivot [0]
      const keys = Array.isArray(item) ? item.slice(0, 1) : [item];
      const values = Array.isArray(item) ? item.slice(1) : [];
      const hash = hashKey(keys);
      let sides = buffer.get(hash);
      if (sides === undefined) buffer.set(hash, (sides = [[], []]));
      sides[port]!.push({ values, item: id });
      if (sides[0]!.length === 0 || sides[1]!.length === 0) return;
      // addToList spreads each list into the result
      const l = sides[0]!.shift()!;
      const r = sides[1]!.shift()!;
      const result: Value[] = [...keys, ...l.values, ...r.values];
      out.emit(result.length === 1 ? result[0]! : result, [l.item, r.item]);
    },
    onComplete() {
      if (--open > 0) return;
      // Items left without a partner are dropped when both inputs are done.
      for (const sides of buffer.values()) {
        for (const side of sides) for (const pending of side) ctx.network.discard(node, pending.item, "join-unmatched");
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
  let header = false;
  let sep = ",";
  for (const [key, value] of named) {
    if (key === "header" && typeof value === "boolean") header = value;
    else if (key === "sep" && typeof value === "string" && value.length === 1) sep = value;
    else throw new UnsupportedFeature(`The \`splitCsv\` option ${key}: ${format(value)}`);
  }
  return simpleOperator(ctx.network, source, "splitCsv", at, (item, id, out) => {
    let rows = 0;
    if (!(item instanceof NfPath)) throw new UnsupportedFeature(`\`splitCsv\` on a ${typeName(item)}`);
    // BufferedReader.readLine: \n, \r and \r\n end a line; blank lines are skipped
    const lines = ctx.fs.read(item).split(/\r\n|\r|\n/);
    if (lines.at(-1) === "") lines.pop();
    let columns: string[] | null = null;
    let i = 0;
    if (header) {
      const first = lines[i++];
      if (first === undefined || first === "") throw new ScriptError("Missing 'header' in CSV file");
      columns = parseCsvLine(first, sep);
      if (columns.some((c) => c === "")) throw new ScriptError("Empty header columns are not allowed in CSV file");
    }
    for (; i < lines.length; i++) {
      const line = lines[i]!;
      if (line === "") continue;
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
