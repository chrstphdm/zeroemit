/**
 * Dataflow network: queue channels and the operators between them.
 *
 * The workflow body only wires the network. `Network.run` then lets the
 * sources emit and delivers the messages: at each step it picks, with the
 * seeded generator, one edge that has a pending message. Order is kept within
 * each edge, as in a dataflow queue; between edges it is random, as between
 * the threads of the real Nextflow.
 */
import { UnsupportedFeature } from "./errors.js";
import { RuntimeObject, type Value } from "./values.js";

const END = Symbol("end");
type Message = { value: Value } | typeof END;

interface Edge {
  queue: Message[];
  target: Operator;
  port: number;
}

/** A queue channel. Several subscribers each receive every item (implicit fork). */
export class Channel extends RuntimeObject {
  readonly edges: Edge[] = [];

  constructor(readonly network: Network) {
    super();
  }

  describe(): string {
    return "channel";
  }

  emit(value: Value): void {
    for (const edge of this.edges) edge.queue.push({ value });
  }

  close(): void {
    for (const edge of this.edges) edge.queue.push(END);
  }
}

export interface Operator {
  /** Receives an item on input `port`. */
  onNext(port: number, value: Value): void;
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

  constructor(private readonly random: () => number) {}

  channel(): Channel {
    return new Channel(this);
  }

  /** A channel that emits `items` (computed when the network starts), then closes. */
  source(items: () => Value[]): Channel {
    const channel = this.channel();
    this.sources.push({ channel, items });
    return channel;
  }

  subscribe(channel: Channel, target: Operator, port = 0): void {
    const edge: Edge = { queue: [], target, port };
    channel.edges.push(edge);
    this.edges.push(edge);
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
      if (message === END) edge.target.onComplete(edge.port);
      else edge.target.onNext(edge.port, message.value);
    }
  }
}

/** An operator with one input: `next` gets each item, the output closes with the input. */
export function simpleOperator(network: Network, source: Channel, next: (value: Value, out: Channel) => void): Channel {
  const out = network.channel();
  network.subscribe(source, {
    onNext: (_port, value) => next(value, out),
    onComplete: () => out.close(),
  });
  return out;
}

export function requireChannel(value: Value, operator: string): Channel {
  if (value instanceof Channel) return value;
  throw new UnsupportedFeature(`Operator \`${operator}\` with an argument that is not a channel`);
}
