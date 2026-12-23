/**
 * Runs a script in the simulator: lint (as `nextflow run` compiles it), wire
 * the entry workflow, then run the dataflow network with a seeded scheduler.
 */
import type { Position } from "./ast/nodes.js";
import { lintScript } from "./lint.js";
import type { Diagnostic } from "./parser/parse.js";
import { linkModules } from "./runtime/modules.js";
import { Network, seededRandom } from "./runtime/dataflow.js";
import { ScriptError, UnsupportedFeature } from "./runtime/errors.js";
import { Interpreter, type InterpreterHost } from "./runtime/interpreter.js";
import type { TaskExecutor, ProducedFile, TaskSchedule, TaskDiagnostic } from "./runtime/path-process.js";
import { VirtualFs } from "./runtime/vfs.js";
import { resolveScope } from "./config/resolve.js";
import { configParams } from "./runtime/launch-params.js";
import { parseMemory } from "./runtime/memory.js";
import { ResourcePool, Scheduler, SimulatedCompletion } from "./runtime/scheduler.js";
import { Tracer, type Trace } from "./trace.js";

/** Launch directory of the virtual file system. Printed paths are shown relative to it. */
export const LAUNCH_DIR = "/launch";

export interface RunOptions {
  /** Initial files, keyed by path relative to the launch directory. */
  files?: Record<string, string>;
  /** Seed of the scheduler: the same seed gives the same run. */
  seed?: number;
  /** Optional pure capability for the supported process subset; never a shell. */
  taskExecutor?: TaskExecutor;
  /** The simulated workstation of the level (`infrastructure`, ADR 0029): without it tasks are not limited and there is no clock. */
  infrastructure?: { model: "local"; cpus: number; memory: string };
  /** The launch line of the level (`launch` field): profiles of `-profile a,b` and `--name value` parameters. */
  launch?: { profile?: readonly string[]; params?: Readonly<Record<string, string | number | boolean>> };
}

export interface RunError {
  /** `unsupported`: outside the simulator's subset; `script`: an error the real Nextflow would also raise. */
  kind: "unsupported" | "script";
  message: string;
  line: number;
  column: number;
}

export interface RunResult {
  status: "success" | "error";
  /** Standard output (`println` and `view`), launch directory prefix removed, as in docs/07-format-niveau.md. */
  stdout: string[];
  /** The lines printed by `view`, normalised the same way. */
  viewLines: string[];
  /** Lint diagnostics; the script does not run when one is an error. */
  diagnostics: Diagnostic[];
  error: RunError | null;
  seed: number;
  /** Plan of the network and ordered events (ADR 0016); empty when the script does not run. */
  trace: Trace;
  /** Actual successfully produced task files; virtual paths are not native hashes. */
  producedFiles?: ProducedFile[];
  /** Logical task scheduling, not native execution times or physical parallelism. */
  taskSchedules?: TaskSchedule[];
  /** Only commands actually submitted to the virtual capability. */
  taskDiagnostics?:TaskDiagnostic[];
}

export function run(script: string, options: RunOptions = {}): RunResult {
  const seed = options.seed ?? 0;
  const normalise = (text: string) => text.split(`${LAUNCH_DIR}/`).join("");
  const tracer = new Tracer(normalise);
  const result: RunResult = { status: "success", stdout: [], viewLines: [], diagnostics: [], error: null, seed, trace: tracer.finish() };
  const linted = lintScript(script);
  result.diagnostics = linted.diagnostics;
  if (linted.script === null || linted.diagnostics.some((d) => d.severity === "error")) {
    result.status = "error";
    return result;
  }

  let partial = "";
  const produced: ProducedFile[] = [];
  const schedules:TaskSchedule[]=[];
  const taskDiagnostics:TaskDiagnostic[]=[];
  if (options.taskExecutor !== undefined) {result.producedFiles = produced;result.taskSchedules=schedules;result.taskDiagnostics=taskDiagnostics;}
  const output: Pick<InterpreterHost, "println" | "print" | "view"> = {
    println: (text) => {
      const lines = normalise(partial + text).split("\n");
      partial = "";
      const stdout = result.stdout.length;
      result.stdout.push(...lines);
      tracer.println(stdout, lines.length);
    },
    print: (text) => {
      // Text without an end of line waits for the next one, as on a terminal.
      const all = partial + text;
      const end = all.lastIndexOf("\n");
      if (end < 0) {
        partial = all;
        return;
      }
      const lines = normalise(all.slice(0, end)).split("\n");
      partial = all.slice(end + 1);
      const stdout = result.stdout.length;
      result.stdout.push(...lines);
      tracer.println(stdout, lines.length);
    },
    view: (text) => {
      const line = normalise(partial + text);
      partial = "";
      const rank = result.stdout.length;
      result.viewLines.push(line);
      const lines = line.split("\n");
      result.stdout.push(...lines);
      return { stdout: rank, count: lines.length };
    },
  };
  try {
    const random = seededRandom(seed);
    const world = options.infrastructure;
    let scheduler: Scheduler | undefined;
    if (world !== undefined) {
      const memory = parseMemory(world.memory, { line: 0, column: 0 });
      scheduler = new Scheduler(new SimulatedCompletion(random), new ResourcePool(world.cpus, memory.bytes));
    }
    const network = new Network(random, tracer, scheduler);
    const host: InterpreterHost = {
      network,
      ...(options.taskExecutor === undefined ? {} : {taskExecutor: options.taskExecutor, produced,schedules,taskDiagnostics}),
      fs: new VirtualFs(LAUNCH_DIR, options.files ?? {}),
      ...output,
    };
    const interpreter = new Interpreter(host);
    const config = options.files?.["nextflow.config"];
    if (config !== undefined || options.launch !== undefined) {
      const scope = resolveScope(config ?? "", { profiles: options.launch?.profile ?? [] });
      host.config = scope;
      host.launchParams = {
        config: configParams(scope),
        launch: options.launch?.params ?? {},
      };
    }
    interpreter.runWorkflow(linkModules(linted.script, options.files ?? {}));
    network.run();
  } catch (error) {
    if (!(error instanceof UnsupportedFeature || error instanceof ScriptError)) throw error;
    const at: Position = error.pos ?? { line: -1, column: -1 };
    result.status = "error";
    result.error = {
      kind: error instanceof UnsupportedFeature ? "unsupported" : "script",
      message: error.message,
      line: at.line,
      column: at.column,
    };
    tracer.error(at, error.message);
  }
  if (partial !== "") {
    const stdout = result.stdout.length;
    result.stdout.push(normalise(partial));
    tracer.println(stdout, 1);
  }
  result.trace = tracer.finish();
  return result;
}
