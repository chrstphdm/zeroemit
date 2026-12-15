/**
 * Execution trace of a run (ADR 0016): the plan of the dataflow network and
 * the ordered events of this run. Plain JSON, so it crosses a Web Worker
 * boundary as it is. The trace records what the operators already do; it
 * adds no behaviour.
 */
import type { Position } from "./ast/nodes.js";
import { formatView, isMap, NfPath, type Value } from "./runtime/values.js";

/** Events kept at most; past it the trace is truncated and says so. */
export const TRACE_LIMIT = 100_000;
/** Unversioned traces are legacy v1; v2 records exact stdout ranges. */
export const TRACE_SCHEMA_VERSION = 2 as const;

export interface TraceNode {
  id: number;
  /** The factory or operator: `of`, `fromPath`, `map`, `filter`, `view`, `splitCsv`, `join`, `branch`… */
  kind: string;
  /** Position of the call in the script (1-based). */
  line: number;
  column: number;
}

export interface TraceEdge {
  id: number;
  from: number;
  to: number;
  /** Input port of the target (`join`: 0 left, 1 right). */
  port: number;
  /** Output of the source the link reads (`branch`: one per label, in order; else 0). */
  output: number;
  /** The channel's name when the code gives it one (`tiles = ...`). */
  name: string | null;
}

/** A structured copy of a value: lists, maps (as entry lists), paths marked as such. */
export type TraceData = null | boolean | number | string | TraceData[] | { map: [string | number | boolean, TraceData][] } | { path: string };

export interface TraceValue {
  /** The text Nextflow gives for it (as `view` prints it), launch directory removed. */
  text: string;
  data: TraceData;
}

export type DiscardReason = "filter" | "map-null" | "join-unmatched" | "split-empty" | "branch-none" | "group-incomplete" | "combine-unmatched" | "merge-unmatched";

export type TraceEvent =
  | { step: number; type: "emit"; node: number; output: number; item: number; parents: number[]; value: TraceValue }
  | { step: number; type: "deliver"; edge: number; item: number }
  | { step: number; type: "discard"; node: number; item: number; reason: DiscardReason }
  | { step: number; type: "view"; node: number; item: number; index: number; stdout: number; count?: number }
  | { step: number; type: "println"; stdout: number; count: number }
  | { step: number; type: "close"; edge: number }
  | { step: number; type: "error"; line: number; column: number; message: string };

/** Distributes `Omit` over the event union. */
type EventInput = TraceEvent extends infer E ? (E extends TraceEvent ? Omit<E, "step"> : never) : never;

export interface Trace {
  /** Absent in legacy traces and graph-only previews. */
  schemaVersion?: typeof TRACE_SCHEMA_VERSION;
  graph: { nodes: TraceNode[]; edges: TraceEdge[] };
  events: TraceEvent[];
  /** True when the run produced more than TRACE_LIMIT events. */
  truncated: boolean;
}

/** Records a run. Edge names are read at the end, once the code has named its channels. */
export class Tracer {
  readonly nodes: TraceNode[] = [];
  private readonly edges: { edge: TraceEdge; name: () => string | null }[] = [];
  private readonly events: TraceEvent[] = [];
  private truncated = false;
  private nextItem = 1;
  private views = 0;

  constructor(private readonly normalise: (text: string) => string) {}

  node(kind: string, at: Position | null): number {
    const id = this.nodes.length + 1;
    this.nodes.push({ id, kind, line: at?.line ?? -1, column: at?.column ?? -1 });
    return id;
  }

  edge(from: number, output: number, to: number, port: number, name: () => string | null): number {
    const id = this.edges.length + 1;
    this.edges.push({ edge: { id, from, to, port, output, name: null }, name });
    return id;
  }

  newItem(): number {
    return this.nextItem++;
  }

  private record(event: EventInput): void {
    if (this.events.length >= TRACE_LIMIT) {
      this.truncated = true;
      return;
    }
    this.events.push({ ...event, step: this.events.length } as TraceEvent);
  }

  emit(node: number, output: number, item: number, parents: number[], value: Value): void {
    if (this.events.length >= TRACE_LIMIT) {
      this.truncated = true;
      return;
    }
    this.record({ type: "emit", node, output, item, parents, value: { text: this.text(value), data: this.data(value) } });
  }

  deliver(edge: number, item: number): void {
    this.record({ type: "deliver", edge, item });
  }

  discard(node: number, item: number, reason: DiscardReason): void {
    this.record({ type: "discard", node, item, reason });
  }

  /** A line printed by `view`; `stdout` is its rank in the standard output. */
  view(node: number, item: number, stdout: number, count: number): void {
    this.record({ type: "view", node, item, index: this.views++, stdout, count });
  }

  println(stdout: number, count: number): void {
    this.record({ type: "println", stdout, count });
  }

  close(edge: number): void {
    this.record({ type: "close", edge });
  }

  error(at: Position, message: string): void {
    this.record({ type: "error", line: at.line, column: at.column, message });
  }

  finish(): Trace {
    const edges = this.edges.map(({ edge, name }) => ({ ...edge, name: name() }));
    return { schemaVersion: TRACE_SCHEMA_VERSION, graph: { nodes: this.nodes, edges }, events: this.events, truncated: this.truncated };
  }

  private text(value: Value): string {
    try {
      return this.normalise(formatView(value));
    } catch {
      return "?";
    }
  }

  private data(value: Value): TraceData {
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
    if (Array.isArray(value)) return value.map((v) => this.data(v));
    if (isMap(value)) return { map: [...value].map(([k, v]) => [k, this.data(v)]) };
    if (value instanceof NfPath) return { path: this.normalise(value.path) };
    return this.text(value);
  }
}
