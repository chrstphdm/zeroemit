/**
 * Process directives of the narrow process subset, literal values only.
 *
 * Nextflow accepts almost any value when it reads a directive and only fails
 * when a task runs (probed with 26.10.7: `cpus 'a'` fails on the first task
 * with `For input string: "a"`, `memory 'abc'` with `Not a valid 'memory'
 * value`), except `label` and `errorStrategy`, which it checks at once. The
 * simulator refuses the values it does not read, with a message that guides,
 * instead of failing later like Nextflow.
 */
import type { ClosureExpr, Expr, ProcessNode, Position } from "../ast/nodes.js";
import { Duration } from "./duration.js";
import { MemoryUnit } from "./memory.js";
import { Decimal, format, type Value } from "./values.js";
import { parseMemory } from "./memory.js";
import { parseDuration } from "./duration.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";

/** The value of a directive as the scheduler reads it: numbers for resources (bytes, milliseconds), text for the others. */
export type DirectiveValue = string | number;

export interface Directives {
  readonly maxForks: number | null;
  /** Every `label` of the process, in order (`withLabel:` selectors match any of them). */
  readonly labels: readonly string[];
  /** The directives written as a closure (`cpus { 2 * task.attempt }`), evaluated for each task. */
  readonly dynamic: Readonly<Record<string, ClosureExpr>>;
  /** Every directive of the process, the last write winning (`cpus 1; cpus 2` gives 2). */
  readonly values: Readonly<Record<string, DirectiveValue>>;
}

const STRATEGIES = ["terminate", "finish", "ignore", "retry"];
const LABEL = /^[A-Za-z]([A-Za-z0-9_]*[A-Za-z0-9])?$/;
const STRING_ONLY = ["tag", "queue", "clusterOptions"];
/** The directives that accept a closure; the others are read when the process is declared. */
export const DYNAMIC = ["cpus", "memory", "time", "tag", "queue"];
const REFUSED: Record<string, string> = {
  container: "`container` in the browser: there is no container here, the stations are built in",
  conda: "`conda`",
  module: "`module`",
  publishDir: "`publishDir`: use `publish:` and `output {}` instead",
  disk: "`disk`",
  scratch: "`scratch`",
  accelerator: "`accelerator`",
  executor: "`executor` as a directive: set it in `nextflow.config`",
};

function literal(e: Expr): string | number | null {
  return e.kind === "constant" && (typeof e.value === "string" || typeof e.value === "number") ? e.value : null;
}

/** `'4 GB'`, `'1h 30m'`: read by the same parsers as `as MemoryUnit` and `as Duration`; null when they refuse the text. */
function quantity(text: string, name: "memory" | "time", at: Position): number | null {
  try {
    return name === "memory" ? parseMemory(text, at).bytes : parseDuration(text, at).ms;
  } catch (error) {
    if (error instanceof ScriptError || error instanceof UnsupportedFeature) return null;
    throw error;
  }
}

/**
 * The value of a directive that comes from a closure or from the configuration, as the scheduler reads it:
 * `cpus` a whole number, `memory` bytes, `time` milliseconds, `tag`, `queue` and `maxRetries` as they are.
 * A text such as '4 GB' or '1h' is read like `as MemoryUnit` and `as Duration`.
 */
export function directiveValue(name: string, value: Value, at: Position | null): DirectiveValue {
  const fail = (): never => {
    throw new UnsupportedFeature(`\`${name}\` with a value the simulator does not read (${typeof value === "string" ? `'${value}'` : String(value)})`, at ?? undefined);
  };
  const here: Position = at ?? { line: 0, column: 0 };
  // A zero given as a quantity ('0 GB', `0.s`) is a real zero in Nextflow, while the number 0 means "not set" (probed): not told apart here.
  const quantityOrFail = (amount: number | null): number => (amount === null || amount === 0 ? fail() : amount);
  if (name === "cpus" || name === "maxRetries") return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : fail();
  if (name === "memory") {
    if (value instanceof MemoryUnit) return quantityOrFail(value.bytes);
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return value;
    if (value instanceof Decimal || (typeof value === "number" && Number.isFinite(value))) throw new ScriptError(`Not a valid 'memory' value in process definition: ${String(value)}`, at);
    const bytes = typeof value === "string" ? quantity(value, "memory", here) : null;
    return bytes !== null && Number.isInteger(bytes) ? quantityOrFail(bytes) : fail();
  }
  if (name === "time") {
    if (value instanceof Duration) return quantityOrFail(value.ms);
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return value;
    return quantityOrFail(typeof value === "string" ? quantity(value, "time", here) : null);
  }
  // A tag is any value, written as text (`tag { x }` with a number or a path gives its text).
  if (name === "tag") return format(value);
  if (name === "queue") return typeof value === "string" ? value : fail();
  return fail();
}

export function parseDirectives(p: ProcessNode): Directives {
  const values: Record<string, DirectiveValue> = {};
  const dynamic: Record<string, ClosureExpr> = {};
  const labels: string[] = [];
  let maxForks: number | null = null;
  for (const stmt of p.directives) {
    const e = stmt.kind === "expr" && stmt.labels.length === 0 ? stmt.expr : undefined;
    if (e?.kind !== "call" || e.object !== null || e.method.kind !== "constant" || typeof e.method.value !== "string") {
      throw new UnsupportedFeature("A process directive that is not `name value`", stmt.pos);
    }
    const name = e.method.value;
    const at: Position = e.pos;
    const arg = e.args.named.length === 0 && e.args.positional.length === 1 ? literal(e.args.positional[0]!) : null;
    const refused = REFUSED[name];
    if (refused !== undefined) throw new UnsupportedFeature(`The directive ${refused}`, at);
    const only = e.args.named.length === 0 && e.args.positional.length === 1 ? e.args.positional[0]! : null;
    if (only?.kind === "closure") {
      if (!DYNAMIC.includes(name)) throw new UnsupportedFeature(`The directive \`${name}\` as a closure (the simulator reads cpus, memory, time, tag and queue that way)`, at);
      // The last write wins, a closure as well as a literal.
      delete values[name];
      dynamic[name] = only;
      continue;
    }
    delete dynamic[name];
    if (arg === null) throw new UnsupportedFeature(`The directive \`${name}\` with a value that is not a literal number or string (closures and variables come later)`, at);
    if (name === "label") {
      if (typeof arg !== "string" || !LABEL.test(arg)) {
        throw new ScriptError(`Not a valid process label: ${arg} -- Label must consist of alphanumeric characters or '_', must start with an alphabetic character and must end with an alphanumeric character`, at);
      }
      values["label"] = arg;
      labels.push(arg);
    } else if (name === "errorStrategy") {
      // The name is not case sensitive (`'Retry'` passes, stored in lower case).
      const strategy = typeof arg === "string" ? arg.toLowerCase() : null;
      if (strategy === null || !STRATEGIES.includes(strategy)) {
        throw new ScriptError(`Unknown error strategy '${arg}' ― Available strategies are: ${STRATEGIES.join(",")}`, at);
      }
      values[name] = strategy;
    } else if (name === "maxForks") {
      if (typeof arg !== "number" || !Number.isSafeInteger(arg) || arg <= 0) throw new UnsupportedFeature("`maxForks` other than a positive whole number", at);
      maxForks = arg;
      values[name] = arg;
    } else if (name === "cpus" || name === "maxRetries") {
      if (typeof arg !== "number" || !Number.isSafeInteger(arg) || arg < 0) throw new UnsupportedFeature(`\`${name}\` other than a whole number from 0`, at);
      values[name] = arg;
    } else if (name === "memory" || name === "time") {
      const amount = typeof arg === "number" ? arg : quantity(arg, name, at);
      if (amount === null || (name === "memory" && !Number.isInteger(amount)) || (typeof arg === "string" && amount === 0)) {
        const example = name === "memory" ? "'4 GB'" : "'1h'";
        throw new UnsupportedFeature(`\`${name}\` with the value '${arg}': write a number or a text such as ${example}`, at);
      }
      values[name] = amount;
    } else if (STRING_ONLY.includes(name)) {
      if (typeof arg !== "string") throw new UnsupportedFeature(`\`${name}\` other than a text`, at);
      values[name] = arg;
    } else {
      throw new UnsupportedFeature(`The directive \`${name}\``, at);
    }
  }
  return { maxForks, values, labels, dynamic };
}
