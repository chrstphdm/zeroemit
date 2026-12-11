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
import type { DiscardReason, Tracer } from "../trace.js";
import { UnsupportedFeature } from "./errors.js";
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
    tracer.emit(this.node, item, parents, value);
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
  private readonly sources: { channel: Channel; items: () => Value[] }[] = [];

  constructor(
    private readonly random: () => number,
    readonly tracer: Tracer,
  ) {}

  /** A new trace node, for an operator wired at `at`. */
  node(kind: string, at: Position | null): number {
    return this.tracer.node(kind, at);
  }

  channel(node: number): Channel {
    return new Channel(this, node);
  }

  /** A channel that emits `items` (computed when the network starts), then closes. */
  source(kind: string, at: Position | null, items: () => Value[]): Channel {
    const channel = this.channel(this.node(kind, at));
    this.sources.push({ channel, items });
    return channel;
  }

  subscribe(channel: Channel, target: Operator, port = 0): void {
    const id = this.tracer.edge(channel.node, target.node, port, () => channel.name);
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
      if (ready.length === 0) return;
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
  const out = network.channel(node);
  network.subscribe(source, {
    node,
    onNext: (_port, value, item) => next(value, item, out),
    onComplete: () => out.close(),
  });
  return out;
}

export function requireChannel(value: Value, operator: string): Channel {
  if (value instanceof Channel) return value;
  throw new UnsupportedFeature(`Operator \`${operator}\` with an argument that is not a channel`);
}
