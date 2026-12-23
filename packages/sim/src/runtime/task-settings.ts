/**
 * The `task` object of a process and the settings a task runs with. Probed
 * with Nextflow 26.10.7 (conformance cases `config-process/task-*`):
 *
 * - without any setting, `task.cpus` is 1, `task.memory`, `task.time`, `task.queue`
 *   and `task.tag` are null, `task.attempt` is 1, `task.maxRetries` is 1;
 * - `task.process` is the process name, `task.index` counts the tasks of the
 *   process from 1 in the order the inputs arrive; `task.name` is `Name (index)` in
 *   an `exec:` block but null in a `script:` block, so the simulator refuses it;
 * - `null` from a closure means "not set" (`cpus` then 1), and so does the number 0 for `memory`
 *   and `time`; `cpus` 0 gives 1; a negative `cpus` fails the task; `tag` is any value written as text;
 * - a directive written as a closure (`cpus { 2 * task.attempt }`) is evaluated
 *   for each task and may read `task`, `params` and the process inputs; it may
 *   read another resolved setting (`memory { task.cpus * 512.MB }`);
 * - priority: generic `process {}` < directive of the process < `withLabel:` <
 *   `withName:` (`config/process.ts`); a selector of the configuration replaces
 *   even a closure.
 */
import type { ClosureExpr } from "../ast/nodes.js";
import { ConfigScope } from "../config/parse.js";
import { processSettings } from "../config/process.js";
import { directiveValue, type DirectiveValue, type Directives } from "./directives.js";
import { Duration } from "./duration.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { MemoryUnit } from "./memory.js";
import type { GMap, MapKey, Value } from "./values.js";

const SETTINGS = ["cpus", "memory", "time", "queue", "tag", "maxRetries"];
const KNOWN = new Set(["attempt", "process", "index", ...SETTINGS]);
const DYNAMIC_MARK = "\u0000dynamic";

/** Evaluates a directive closure with the given variables in scope. */
export type EvaluateDirective = (closure: ClosureExpr, variables: Readonly<Record<string, Value>>) => Value;

export interface TaskSource {
  readonly process: string;
  readonly directives: Directives;
  readonly config: ConfigScope | null;
  readonly evaluate: EvaluateDirective;
}

/** The `task` map: a setting is resolved when it is first read, so a closure can read another one. */
class TaskMap extends Map<MapKey, Value> {
  private readonly resolving = new Set<string>();
  private readonly settings: Map<string, ConfigValueLike>;
  readonly resolved: Record<string, DirectiveValue> = {};

  constructor(
    private readonly source: TaskSource,
    private readonly index: number,
    private readonly inputs: Readonly<Record<string, Value>>,
    private readonly attempt: 1 | 2,
  ) {
    super();
    const labels = source.directives.labels;
    const directives: Record<string, string | number> = { ...source.directives.values };
    for (const name of Object.keys(source.directives.dynamic)) directives[name] = DYNAMIC_MARK;
    this.settings = source.config === null ? new Map(Object.entries(directives)) : processSettings(source.config, { name: source.process, labels: [...labels], directives });
    for (const [key, value] of this.settings) {
      // Resolved once before the workflow starts. It is not a task.* property.
      if (key === "executor") continue;
      if (SETTINGS.includes(key) || key === "ext" || key.startsWith("ext.") || value === directives[key]) continue;
      // A setting only the configuration gives: it would change the run, and the simulator does not apply it yet.
      throw new UnsupportedFeature(`The setting \`process.${key}\` in the configuration`);
    }
  }

  override has(key: MapKey): boolean {
    return typeof key === "string" && KNOWN.has(key);
  }

  override get(key: MapKey): Value | undefined {
    if (typeof key !== "string" || !KNOWN.has(key)) throw new UnsupportedFeature(`\`task.${String(key)}\` (the simulator reads ${[...KNOWN].join(", ")})`);
    switch (key) {
      case "attempt":
        return this.attempt;
      case "process":
        return this.source.process;
      case "index":
        return this.index;
      default:
        return this.setting(key);
    }
  }

  private setting(key: string): Value {
    if (this.resolving.has(key)) throw new UnsupportedFeature(`\`${key}\` that depends on itself`);
    this.resolving.add(key);
    try {
      let raw: Value | undefined = this.settings.get(key) as Value | undefined;
      let value: DirectiveValue | null;
      if (raw === DYNAMIC_MARK) {
        const closure = this.source.directives.dynamic[key]!;
        raw = this.source.evaluate(closure, { ...this.inputs, task: this });
        if (key === "cpus" && typeof raw === "number" && raw < 0) throw new ScriptError(`Directive 'cpus' cannot be a negative value - offending value: ${raw}`, closure.pos);
        value = raw === null ? null : directiveValue(key, raw, closure.pos);
      } else if (raw === undefined) {
        value = null;
      } else value = directiveValue(key, raw, null);
      // Probed: null is "not set", and so is the number 0 for `memory` and `time`; `cpus` 0 or null gives 1.
      if (value === 0 && (key === "memory" || key === "time")) value = null;
      if ((value === null || value === 0) && key === "cpus") value = 1;
      if (value === null && key === "maxRetries") value = 1;
      if (value !== null) this.resolved[key] = value;
      if (typeof value === "number" && key === "memory") return new MemoryUnit(value);
      if (typeof value === "number" && key === "time") return new Duration(value);
      return value;
    } finally {
      this.resolving.delete(key);
    }
  }
}

type ConfigValueLike = string | number | boolean | null | ConfigValueLike[];

export interface ResolvedTask {
  /** The value of `task` for the closures and the script. */
  readonly task: GMap;
  /** The settings the task runs with: memory in bytes, time in milliseconds. */
  readonly settings: Readonly<Record<string, DirectiveValue>>;
}

/** Resolves every setting of one task. `index` counts the tasks of the process from 1. */
export function resolveTask(source: TaskSource, index: number, inputs: Readonly<Record<string, Value>>, attempt?: 1 | 2): ResolvedTask {
  const task = new TaskMap(source, index, inputs, attempt ?? 1);
  // Keep the original scheduler snapshots for levels without a retry model.
  if (attempt !== undefined) task.resolved["attempt"] = attempt;
  for (const key of SETTINGS) task.get(key);
  return { task, settings: task.resolved };
}
