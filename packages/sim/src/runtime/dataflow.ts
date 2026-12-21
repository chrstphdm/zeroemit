/**
 * Dataflow network: queue channels and the operators between them.
 *
 * The workflow body only wires the network. `Network.run` then lets the
 * sources emit and delivers the messages: at each step it picks, with the
 * seeded generator, one edge that has a pending message. Order is kept within
 * each edge, as in a dataflow queue; between edges it is random, as between
 * the threads of the real Nextflow.
 *
 * Every emission, delivery and closing is recorded in the trace (ADR 0016).
 */
import type { Position } from "../ast/nodes.js";
import { Scheduler, SeededCompletion } from "./scheduler.js";
import type { DiscardReason, Tracer } from "../trace.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { RuntimeObject, type Value } from "./values.js";

const END = Symbol("end");
type Message = { value: Value; item: number } | typeof END;

interface Edge {
  id: number;
  queue: Message[];
  target: Operator;
  port: number;
}

/** A queue channel. Several subscribers each receive every item (implicit fork). */
export class Channel extends RuntimeObject {
  readonly edges: Edge[] = [];
  /** The name the code gives it (`tiles = ...`), first one wins. */
  name: string | null = null;

  constructor(
    readonly network: Network,
    /** The trace node that writes to this channel. */
    readonly node: number,
    /** Which output of that node it is (`branch`: one per label). */
    readonly output = 0,
    public mode: "queue" | "value" = "queue",
  ) {
    super();
  }

  describe(): string {
    return "channel";
  }

  /** Emits a value; `parents` are the trace items it comes from. Returns its item id. */
  emit(value: Value, parents: number[] = []): number {
    const tracer = this.network.tracer;
    const item = tracer.newItem();
    tracer.emit(this.node, this.output, item, parents, value);
    for (const edge of this.edges) edge.queue.push({ value, item });
    return item;
  }

  close(): void {
    for (const edge of this.edges) edge.queue.push(END);
  }
}

export interface Operator {
  /** The trace node of this operator. */
  node: number;
  /** Receives an item on input `port`; `item` is its trace id. */
  onNext(port: number, value: Value, item: number): void;
  /** Input `port` has no more items. */
  onComplete(port: number): void;
}

/** Seeded generator (mulberry32): the same seed gives the same run. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Network {
  private readonly edges: Edge[] = [];
  readonly scheduler: Scheduler;
  /** Logical task completion, independent of wall-clock time; the scheduler decides the order of the ends. */
  deferTask(complete: () => void, durationMs = 0): void { this.scheduler.submit(complete, durationMs); }
  private readonly sources: { channel: Channel; items: () => Value[] }[] = [];

  constructor(
    private readonly random: () => number,
    readonly tracer: Tracer,
    scheduler?: Scheduler,
  ) {
    this.scheduler = scheduler ?? new Scheduler(new SeededCompletion(random));
  }

  /** A new trace node, for an operator wired at `at`. */
  node(kind: string, at: Position | null): number {
    return this.tracer.node(kind, at);
  }

  channel(node: number, output = 0, mode: "queue" | "value" = "queue"): Channel {
    return new Channel(this, node, output, mode);
  }

  /** A channel that emits `items` (computed when the network starts), then closes. */
  source(kind: string, at: Position | null, items: () => Value[], mode: "queue" | "value" = "queue"): Channel {
    const channel = this.channel(this.node(kind, at),0,mode);
    this.sources.push({ channel, items });
    return channel;
  }

  subscribe(channel: Channel, target: Operator, port = 0): void {
    const id = this.tracer.edge(channel.node, channel.output, target.node, port, () => channel.name);
    const edge: Edge = { id, queue: [], target, port };
    channel.edges.push(edge);
    this.edges.push(edge);
  }

  discard(node: number, item: number, reason: DiscardReason): void {
    this.tracer.discard(node, item, reason);
  }

  run(): void {
    for (const { channel, items } of this.sources) {
      for (const item of items()) channel.emit(item);
      channel.close();
    }
    for (;;) {
      const ready = this.edges.filter((edge) => edge.queue.length > 0);
      // Drain ready dataflow messages before completing a logical task.
      // This allows waiting tasks to be admitted up to the process limit.
      if (ready.length === 0) {
        if (!this.scheduler.finishNext()) return;
        continue;
      }
      const edge = ready[Math.floor(this.random() * ready.length)]!;
      const message = edge.queue.shift()!;
      if (message === END) {
        this.tracer.close(edge.id);
        edge.target.onComplete(edge.port);
      } else {
        this.tracer.deliver(edge.id, message.item);
        edge.target.onNext(edge.port, message.value, message.item);
      }
    }
  }
}

/** An operator with one input: `next` gets each item, the output closes with the input. */
export function simpleOperator(
  network: Network,
  source: Channel,
  kind: string,
  at: Position | null,
  next: (value: Value, item: number, out: Channel) => void,
): Channel {
  const node = network.node(kind, at);
  const out = network.channel(node,0,source.mode);
  network.subscribe(source, {
    node,
    onNext: (_port, value, item) => next(value, item, out),
    onComplete: () => out.close(),
  });
  return out;
}

/**
 * The named outputs of an operator (`branch`): `out.oil` is a channel, named
 * after its label for the trace.
 */
export class ChannelOut extends RuntimeObject {
  constructor(readonly channels: ReadonlyMap<string, Channel>, rename = true) {
    super();
    if (rename) for (const [name, channel] of channels) channel.name = name;
  }

  /** The channel itself when there is only one: a single output works wherever a channel does. */
  get sole(): Channel | null {
    return this.channels.size === 1 ? [...this.channels.values()][0]! : null;
  }

  describe(): string {
    return "ChannelOut";
  }

  get(name: string): Channel {
    const channel = this.channels.get(name);
    // The real message (Nextflow 26.10.7), word for word.
    if (channel === undefined) {
      throw new ScriptError(
        `No such variable: Exception evaluating property '${name}' for nextflow.script.ChannelOut, Reason: groovy.lang.MissingPropertyException: No such property: ${name} for class: groovyx.gpars.dataflow.DataflowBroadcast`,
      );
    }
    return channel;
  }
}

export function requireChannel(value: Value, operator: string): Channel {
  if (value instanceof Channel) return value;
  if (value instanceof ChannelOut && value.sole !== null) return value.sole;
  throw new UnsupportedFeature(`Operator \`${operator}\` with an argument that is not a channel`);
}
