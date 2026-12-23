/**
 * Zero Emit simulator entry point.
 *
 * This package must never depend on the DOM or on Node-only APIs, so that it
 * runs in the browser, the CLI and the tests.
 */
export const SIM_VERSION = "0.0.0";

export { parseScript, type Diagnostic, type ParseOutput } from "./parser/parse.js";
export { lintScript, type LintOutput } from "./lint.js";
export { resolveExecutor, type SimulatedExecutor } from "./config/executor.js";
export { resolveConfig, type ResolveOptions } from "./config/resolve.js";
export type * as Ast from "./ast/nodes.js";
export { run, LAUNCH_DIR, type RunOptions, type RunResult, type RunError } from "./run.js";
export {
  TRACE_LIMIT,
  TRACE_SCHEMA_VERSION,
  type DiscardReason,
  type Trace,
  type TraceData,
  type TraceEdge,
  type TraceEvent,
  type TraceNode,
  type TraceValue,
} from "./trace.js";

export type { TaskRequest, TaskResponse, TaskExecutor, ProducedFile, TaskSchedule, TaskScheduleEvent, TaskDiagnostic } from "./runtime/path-process.js";
