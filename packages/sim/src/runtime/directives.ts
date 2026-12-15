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
import type { Expr, ProcessNode, Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";

/** The value of a directive as the scheduler reads it: numbers for resources (bytes, milliseconds), text for the others. */
export type DirectiveValue = string | number;

export interface Directives {
  readonly maxForks: number | null;
  /** Every directive of the process, the last write winning (`cpus 1; cpus 2` gives 2). */
  readonly values: Readonly<Record<string, DirectiveValue>>;
}

const STRATEGIES = ["terminate", "finish", "ignore", "retry"];
const LABEL = /^[A-Za-z]([A-Za-z0-9_]*[A-Za-z0-9])?$/;
const MEMORY_UNITS: Record<string, number> = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 };
const TIME_UNITS: Record<string, number> = { ms: 1, s: 1000, sec: 1000, m: 60_000, min: 60_000, h: 3_600_000, d: 86_400_000 };
const STRING_ONLY = ["tag", "queue", "clusterOptions"];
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

function quantity(text: string, units: Record<string, number>): number | null {
  const match = /^(\d+(?:\.\d+)?) ?([A-Za-z]+)$/.exec(text.trim());
  const unit = match === null ? undefined : units[match[2]!];
  return match === null || unit === undefined ? null : Number(match[1]) * unit;
}

export function parseDirectives(p: ProcessNode): Directives {
  const values: Record<string, DirectiveValue> = {};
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
    if (arg === null) throw new UnsupportedFeature(`The directive \`${name}\` with a value that is not a literal number or string (closures and variables come later)`, at);
    if (name === "label") {
      if (typeof arg !== "string" || !LABEL.test(arg)) {
        throw new ScriptError(`Not a valid process label: ${arg} -- Label must consist of alphanumeric characters or '_', must start with an alphabetic character and must end with an alphanumeric character`, at);
      }
      values["label"] = arg;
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
      const units = name === "memory" ? MEMORY_UNITS : TIME_UNITS;
      const amount = typeof arg === "number" ? arg : quantity(arg, units);
      // A fraction of a byte fails on the first task in Nextflow (`memory '0.5 B'`), so it is refused here.
      if (amount === null || (name === "memory" && !Number.isInteger(amount))) {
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
  return { maxForks, values };
}
