/**
 * Channel factories and operators of the simulator, each ported from its
 * Nextflow 26.10.7 source (modules/nextflow/.../extension, splitter) and
 * checked by a case in conformance/cases/.
 */
import { Channel, simpleOperator, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Closure, format, hashKey, NfPath, truth, typeName, type GMap, type Value } from "./values.js";
import type { VirtualFs } from "./vfs.js";

export interface OperatorContext {
  network: Network;
  fs: VirtualFs;
  /** Prints a line produced by `view`. */
  view: (line: string) => void;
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

export function channelFactory(ctx: OperatorContext, method: string, named: Named, args: Value[]): Channel {
  switch (method) {
    case "of":
      noOptions("channel.of", named);
      return ctx.network.source(() => args);
    case "fromPath": {
      noOptions("channel.fromPath", named);
      const pattern = args[0];
      if (args.length !== 1 || typeof pattern !== "string") {
        throw new UnsupportedFeature("`channel.fromPath` with an argument that is not a single string");
      }
      return ctx.network.source(() => ctx.fs.match(pattern));
    }
    default:
      throw new UnsupportedFeature(`\`channel.${method}\``);
  }
}

// -- operators --------------------------------------------------------------------

export function channelOperator(ctx: OperatorContext, source: Channel, method: string, named: Named, args: Value[]): Channel {
  switch (method) {
    case "map": {
      noOptions(method, named);
      const closure = closureArg(method, args)!;
      // MapOp: a null result is not emitted (conformance case map-null).
      return simpleOperator(ctx.network, source, (value, out) => {
        const result = ctx.call(closure, [value]);
        if (result !== null) out.emit(result);
      });
    }
    case "filter": {
      noOptions(method, named);
      const closure = closureArg(method, args)!;
      return simpleOperator(ctx.network, source, (value, out) => {
        if (truth(ctx.call(closure, [value]))) out.emit(value);
      });
    }
    case "view": {
      noOptions(method, named);
      const closure = closureArg(method, args, true);
      return simpleOperator(ctx.network, source, (value, out) => {
        ctx.view(format(closure === null ? value : ctx.call(closure, [value])));
        out.emit(value);
      });
    }
    case "splitCsv":
      if (args.length > 0) throw new UnsupportedFeature("`splitCsv` with positional arguments");
      return splitCsv(ctx, source, named);
    case "join": {
      noOptions(method, named);
      const right = args[0];
      if (args.length !== 1) throw new UnsupportedFeature("`join` without exactly one channel argument");
      if (!(right instanceof Channel)) throw new ScriptError("Invalid operator `join` argument -- it must be a channel type");
      return join(ctx, source, right);
    }
    default:
      throw new UnsupportedFeature(`Operator \`${method}\``);
  }
}

/**
 * `join` without options (JoinOp): items are buffered by key and by side;
 * when both sides hold an item for a key, the first of each is emitted as
 * `[key, left values..., right values...]`. Unmatched items are dropped.
 */
function join(ctx: OperatorContext, left: Channel, right: Channel): Channel {
  const out = ctx.network.channel();
  // key -> side -> pending value lists
  const buffer = new Map<string, Value[][][]>();
  let open = 2;
  const operator = {
    onNext(port: number, item: Value) {
      // DataflowHelper.makeKey with pivot [0]
      const keys = Array.isArray(item) ? item.slice(0, 1) : [item];
      const values = Array.isArray(item) ? item.slice(1) : [];
      const hash = hashKey(keys);
      let sides = buffer.get(hash);
      if (sides === undefined) buffer.set(hash, (sides = [[], []]));
      sides[port]!.push(values);
      if (sides[0]!.length === 0 || sides[1]!.length === 0) return;
      // addToList spreads each list into the result
      const result: Value[] = [...keys, ...sides[0]!.shift()!, ...sides[1]!.shift()!];
      out.emit(result.length === 1 ? result[0]! : result);
    },
    onComplete() {
      if (--open === 0) out.close();
    },
  };
  ctx.network.subscribe(left, operator, 0);
  ctx.network.subscribe(right, operator, 1);
  return out;
}

/** `splitCsv` (CsvSplitter, CsvParser) with the options `header: true` and `sep`. */
function splitCsv(ctx: OperatorContext, source: Channel, named: Named): Channel {
  let header = false;
  let sep = ",";
  for (const [key, value] of named) {
    if (key === "header" && typeof value === "boolean") header = value;
    else if (key === "sep" && typeof value === "string" && value.length === 1) sep = value;
    else throw new UnsupportedFeature(`The \`splitCsv\` option ${key}: ${format(value)}`);
  }
  return simpleOperator(ctx.network, source, (item, out) => {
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
      if (columns === null) {
        out.emit(tokens);
      } else {
        const record: GMap = new Map();
        columns.forEach((column, c) => record.set(column, tokens[c] ?? null));
        out.emit(record);
      }
    }
  });
}

/** CsvParser.parse without quote character: split on the separator, keeping empty fields. */
export function parseCsvLine(line: string, sep: string): string[] {
  return line.split(sep);
}
