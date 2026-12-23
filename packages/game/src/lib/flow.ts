/**
 * The Flow band's model (docs/12-ecran-de-jeu.md, ADR 0016): where each
 * station sits, and where each token is at a given step of the trace.
 * Pure functions, no DOM: the band only draws what this module computes,
 * and this module only reads the trace. It invents no behaviour.
 */
import type { Trace, TraceEdge, TraceEvent, TraceNode, TraceValue } from "@zeroemit/sim";

export type Point = readonly [number, number];

export interface PlacedNode extends TraceNode {
  x: number;
  y: number;
  /** The call's arguments or closure, as written in the code (shortened). */
  detail: string;
  /** True when this run discards items here (the band draws its bin). */
  discards: boolean;
}

export interface PlacedEdge extends TraceEdge {
  points: Point[];
  length: number;
}

export interface FlowLayout {
  width: number;
  height: number;
  nodes: PlacedNode[];
  edges: PlacedEdge[];
}

export const STATION_R = 20;
const COLUMN = 156;
/** Lane pitch: wider when a station keeps a column under it (waits, discards). */
const LANE = 176;
const LANE_TIGHT = 116;
const MARGIN_X = 84;
/** Room right of a station with no reader, for the pile of what came out. */
const PILE_ROOM = 150;
/** Room above a lane for the station's name and call. */
const MARGIN_TOP = 70;
/** Room below the last lane for the column under its stations. */
const MARGIN_BOTTOM = 150;
const MARGIN_BOTTOM_TIGHT = 44;
/** Longest call text: 21 characters of Mono 11px (about 139 units) leave a gap within a 156-unit column. */
const DETAIL_MAX = 21;
/** A link leaving level runs past the station's call text before it turns. */
const LABEL_CLEAR = 44;

/** The text after the method name: `(…)` or `{ … }`, on its line, shortened. */
export function callDetail(code: string, node: TraceNode): string {
  const line = code.split(/\r\n|\r|\n/)[node.line - 1];
  if (line === undefined || node.column < 1) return "";
  const rest = line.slice(node.column - 1 + node.kind.length).trim();
  const open = rest[0];
  if (open !== "(" && open !== "{") return "";
  const close = open === "(" ? ")" : "}";
  let depth = 0;
  let end = -1;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === open) depth++;
    else if (rest[i] === close && --depth === 0) {
      end = i;
      break;
    }
  }
  let text = end === -1 ? `${open} … ${close}` : rest.slice(0, end + 1);
  if (open === "(") text = text.slice(1, -1).trim();
  return text.length > DETAIL_MAX ? `${text.slice(0, DETAIL_MAX - 1)}…` : text;
}

/**
 * Columns by depth (a station sits right of all its inputs), lanes by
 * line: a station continues the lane of its first input when that lane is
 * still free at its column, otherwise it opens a new one.
 */
export function layout(trace: Trace, code: string): FlowLayout {
  const { nodes, edges } = trace.graph;
  const inputs = new Map<number, TraceEdge[]>();
  for (const e of edges) inputs.set(e.to, [...(inputs.get(e.to) ?? []), e].sort((a, b) => a.port - b.port || a.id - b.id));
  const column = new Map<number, number>();
  const columnOf = (id: number, seen: Set<number> = new Set()): number => {
    const known = column.get(id);
    if (known !== undefined) return known;
    if (seen.has(id)) return 0;
    seen.add(id);
    const c = Math.max(-1, ...(inputs.get(id) ?? []).map((e) => columnOf(e.from, seen))) + 1;
    column.set(id, c);
    return c;
  };
  const lane = new Map<number, number>();
  /** Lanes already used, per column. */
  const taken = new Map<number, Set<number>>();
  const take = (c: number, l: number) => taken.set(c, (taken.get(c) ?? new Set()).add(l));
  const free = (c: number, l: number) => !(taken.get(c)?.has(l) ?? false);
  let lanes = 0;
  /** Lanes continued by a station already: the next reader of the same channel branches off. */
  const continued = new Set<string>();
  for (const node of [...nodes].sort((a, b) => a.id - b.id)) {
    const c = columnOf(node.id);
    const first = inputs.get(node.id)?.[0];
    let l: number | undefined;
    if (first !== undefined) {
      const from = lane.get(first.from);
      const key = `${first.from}`;
      if (from !== undefined && !continued.has(key) && free(c, from)) {
        // The lane runs straight through any columns skipped between the two.
        l = from;
        continued.add(key);
      }
    }
    // A source, or a second reader of a channel: a lane of its own.
    l ??= lanes;
    lane.set(node.id, l);
    take(c, l);
    lanes = Math.max(lanes, l + 1);
  }
  const columns = Math.max(0, ...[...column.values()]) + 1;
  const placed: PlacedNode[] = nodes.map((node) => ({
    ...node,
    x: MARGIN_X + (column.get(node.id) ?? 0) * COLUMN,
    y: MARGIN_TOP + (lane.get(node.id) ?? 0) * LANE,
    detail: callDetail(code, node),
    discards: trace.events.some((e) => e.type === "discard" && e.node === node.id),
  }));
  const at = new Map(placed.map((n) => [n.id, n]));
  const last = columns - 1;
  const pile = placed.some((n) => column.get(n.id) === last && !edges.some((e) => e.from === n.id));
  // Lanes stay tight unless a station can keep tokens under it in this trace.
  const keeps = (n: PlacedNode): boolean => n.discards || waits({ width: 0, height: 0, nodes: placed, edges: [] } as FlowLayout, n.id, edges);
  const roomy = placed.some(keeps);
  const pitch = roomy ? LANE : LANE_TIGHT;
  // Room under the last lane only when one of its stations keeps tokens there.
  const bottomRoomy = placed.some((n) => lane.get(n.id) === lanes - 1 && keeps(n));
  for (const n of placed) n.y = MARGIN_TOP + (lane.get(n.id) ?? 0) * pitch;
  const placedEdges = edges.map((edge): PlacedEdge => {
    const a = at.get(edge.from)!;
    const b = at.get(edge.to)!;
    const points = route([a.x, a.y], [b.x, b.y], (inputs.get(edge.to)?.length ?? 0) > 1);
    return { ...edge, points, length: polylineLength(points) };
  });
  return {
    width: MARGIN_X + (columns - 1) * COLUMN + (pile ? PILE_ROOM : MARGIN_X),
    height: MARGIN_TOP + (bottomRoomy ? MARGIN_BOTTOM : MARGIN_BOTTOM_TIGHT) + (lanes - 1) * pitch,
    nodes: placed,
    edges: placedEdges,
  };
}

/** Project the existing routes onto a tighter grid without rerunning the trace. */
export function compactLayout(plan: FlowLayout, available: number, paired = false): FlowLayout {
  const columns = new Set(plan.nodes.map(n => n.x)).size || 1;
  const rows = new Set(plan.nodes.map(n => n.y)).size || 1;
  const pitch = Math.max(68, Math.min(115, available / columns));
  const lane = plan.nodes.some(n => n.discards || waits(plan, n.id)) ? LANE : LANE_TIGHT;
  const x = (v: number) => ((v - MARGIN_X) / COLUMN + 0.5) * pitch;
  // On a short desktop put the two labels outside the pair of tracks.
  const y = (v: number) => ((v - MARGIN_TOP) / lane) * (paired ? 24 : 68) + (paired ? 25 : 38);
  return {
    width: columns * pitch,
    height: paired ? 74 : rows * 68,
    nodes: plan.nodes.map(n => ({ ...n, x: x(n.x), y: y(n.y) })),
    edges: plan.edges.map(edge => {
      const points: Point[] = edge.points.map(([a, b]) => [x(a), y(b)]);
      return { ...edge, points, length: polylineLength(points) };
    }),
  };
}

/**
 * Straight when level; otherwise level, one 45° run into the target's lane, level.
 * With `shared` (the target has several inputs), the 45° run goes into the station.
 */
export function route(a: Point, b: Point, shared = false): Point[] {
  const dy = b[1] - a[1];
  if (dy === 0) return [a, b];
  const run = Math.abs(dy);
  const lead = STATION_R + 16;
  const dx = b[0] - a[0];
  // Into a station with several inputs, a link from another lane keeps its
  // 45° run to the ring: its queue never shares the level entry of the others.
  if (shared && dx >= run + lead) return [a, [b[0] - run, a[1]], b];
  if (dx < run + 2 * lead) {
    // Too close for 45°: a steeper run, still leaving and entering level.
    // Down to a lower lane: drop early, then run level under the target's call text.
    if (dy > 0 && dx > 2 * lead) return [a, [a[0] + lead, a[1]], [a[0] + lead, b[1]], b];
    const out = Math.min(LABEL_CLEAR, dx - 2 * lead);
    return dx > 2 * lead ? [a, [a[0] + lead + Math.max(0, out), a[1]], [b[0] - lead, b[1]], b] : [a, b];
  }
  const bend = b[0] - lead - run;
  return [a, [bend, a[1]], [bend + run, b[1]], b];
}

export function polylineLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]);
  return total;
}

/** The point at `distance` from the start of the polyline (clamped). */
export function pointAt(points: readonly Point[], distance: number): Point {
  let left = Math.max(0, distance);
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (left <= len) return len === 0 ? [x0, y0] : [x0 + ((x1 - x0) * left) / len, y0 + ((y1 - y0) * left) / len];
    left -= len;
  }
  return points.at(-1) ?? [0, 0];
}

// -- replay --------------------------------------------------------------------------

/**
 * Where a token is:
 * - `edge`: queued on a link, `slot` 0 being the next to be delivered;
 * - `node`: taken by a station and not yet used (the waits before `join`);
 * - `out`: emitted on a channel nobody reads (the end of the line);
 * - `bin`: discarded at that station, with the reason.
 */
export type Place =
  | { kind: "edge"; edge: number; slot: number }
  | { kind: "node"; node: number; port: number; slot: number }
  | { kind: "out"; node: number; slot: number }
  | { kind: "bin"; node: number; slot: number; reason: string };

export interface Token {
  /** Unique while on screen: an item read by two stations is two tokens. */
  key: string;
  item: number;
  value: TraceValue;
  place: Place;
  /** The station the token comes from, for its entrance. */
  origin: number;
}

/** Trace events the band shows one at a time, including channel closure. */
export function visibleSteps(trace: Trace): number[] {
  const steps: number[] = [];
  trace.events.forEach((event, i) => {
    steps.push(i);
  });
  return steps;
}

/** The state of the network after a prefix of the trace's events. */
export class Replay {
  readonly #trace: Trace;
  /** Links by the output they read, `node:output` (`branch` has one output per label). */
  readonly #outgoing = new Map<string, number[]>();
  readonly #target = new Map<number, TraceEdge>();
  readonly #values = new Map<number, TraceValue>();
  readonly #origin = new Map<number, number>();
  /** Queue per edge, head first. */
  #queues = new Map<number, string[]>();
  #atNode = new Map<number, { key: string; item: number; port: number }[]>();
  #out = new Map<number, number[]>();
  #bins = new Map<number, { item: number; reason: string }[]>();
  #closed = new Set<number>();
  #views = new Map<number, number>();
  #next = 0;
  /** `combine` stations: an item stays to pair with every later item of the other side, until both inputs close. */
  readonly #keeps = new Set<number>();

  constructor(trace: Trace) {
    this.#trace = trace;
    for (const n of trace.graph.nodes) if (n.kind === "combine") this.#keeps.add(n.id);
    for (const e of trace.graph.edges) {
      this.#outgoing.set(`${e.from}:${e.output}`, [...(this.#outgoing.get(`${e.from}:${e.output}`) ?? []), e.id]);
      this.#target.set(e.id, e);
    }
  }

  /** Index of the next event to apply. */
  get position(): number {
    return this.#next;
  }

  get done(): boolean {
    return this.#next >= this.#trace.events.length;
  }

  /** Applies events up to and including index `step`. */
  advanceTo(step: number): void {
    while (this.#next <= step && this.#next < this.#trace.events.length) this.#apply(this.#trace.events[this.#next++]!);
  }

  #apply(event: TraceEvent): void {
    switch (event.type) {
      case "emit": {
        this.#values.set(event.item, event.value);
        this.#origin.set(event.item, event.node);
        const here = this.#atNode.get(event.node) ?? [];
        if (!this.#keeps.has(event.node)) {
          this.#atNode.set(
            event.node,
            here.filter((t) => !event.parents.includes(t.item)),
          );
        }
        const edges = this.#outgoing.get(`${event.node}:${event.output}`) ?? [];
        if (edges.length === 0) this.#out.set(event.node, [...(this.#out.get(event.node) ?? []), event.item]);
        for (const edge of edges) this.#queues.set(edge, [...(this.#queues.get(edge) ?? []), `${event.item}:${edge}`]);
        break;
      }
      case "deliver": {
        const key = `${event.item}:${event.edge}`;
        this.#queues.set(
          event.edge,
          (this.#queues.get(event.edge) ?? []).filter((k) => k !== key),
        );
        const edge = this.#target.get(event.edge)!;
        this.#atNode.set(edge.to, [...(this.#atNode.get(edge.to) ?? []), { key, item: event.item, port: edge.port }]);
        break;
      }
      case "discard": {
        this.#atNode.set(
          event.node,
          (this.#atNode.get(event.node) ?? []).filter((t) => t.item !== event.item),
        );
        this.#bins.set(event.node, [...(this.#bins.get(event.node) ?? []), { item: event.item, reason: event.reason }]);
        break;
      }
      case "view":
        this.#views.set(event.node, (this.#views.get(event.node) ?? 0) + 1);
        break;
      case "close": {
        this.#closed.add(event.edge);
        const to = this.#target.get(event.edge)?.to;
        // A combine station lets go of what it kept once all its inputs are done.
        if (to !== undefined && this.#keeps.has(to) && this.#trace.graph.edges.filter((e) => e.to === to).every((e) => this.#closed.has(e.id))) {
          this.#atNode.set(to, []);
        }
        break;
      }
      case "println":
      case "error":
        break;
    }
  }

  tokens(): Token[] {
    const out: Token[] = [];
    const value = (item: number): TraceValue => this.#values.get(item) ?? { text: "?", data: null };
    const origin = (item: number): number => this.#origin.get(item) ?? 0;
    for (const [edge, keys] of this.#queues) {
      keys.forEach((key, slot) => {
        const item = Number(key.split(":")[0]);
        out.push({ key, item, value: value(item), origin: origin(item), place: { kind: "edge", edge, slot } });
      });
    }
    for (const [node, list] of this.#atNode) {
      const perPort = new Map<number, number>();
      for (const t of list) {
        const slot = perPort.get(t.port) ?? 0;
        perPort.set(t.port, slot + 1);
        out.push({ key: t.key, item: t.item, value: value(t.item), origin: origin(t.item), place: { kind: "node", node, port: t.port, slot } });
      }
    }
    for (const [node, items] of this.#out) {
      items.forEach((item, slot) => out.push({ key: `${item}:out`, item, value: value(item), origin: node, place: { kind: "out", node, slot } }));
    }
    for (const [node, items] of this.#bins) {
      items.forEach(({ item, reason }, slot) =>
        out.push({ key: `${item}:bin:${node}`, item, value: value(item), origin: node, place: { kind: "bin", node, slot, reason } }),
      );
    }
    return out;
  }

  closed(): ReadonlySet<number> {
    return this.#closed;
  }

  /** Lines printed so far by each `view` station. */
  views(): ReadonlyMap<number, number> {
    return this.#views;
  }
}

/** The tile a value names, when it is a tile reading `map/tiles/<id>.json`. */
export function tileOf(value: TraceValue["data"]): string | null {
  if (value !== null && typeof value === "object" && "path" in value) {
    const m = /(?:^|\/)map\/tiles\/([^/]+)\.json$/.exec(value.path);
    return m?.[1] ?? null;
  }
  return null;
}

// -- token positions -------------------------------------------------------------------

/** Gap between two queued tokens. */
const GAP = 6;
/** The column under a station: its first row, the row height, the rows drawn. */
export const COLUMN_TOP = STATION_R + 32;
export const ROW_H = 28;
export const ROWS = 3;

export interface Placed {
  token: Token;
  x: number;
  y: number;
}

/** Count copies by location. Keep a sample for the tooltip, never merge two links. */
export function tokenGroups(plan: FlowLayout, tokens: readonly Token[]) {
  const groups = new Map<string, Placed & { count: number }>();
  for (const token of tokens) {
    const p = token.place;
    const key = p.kind === "edge" ? `edge:${p.edge}` : `${p.kind}:${p.node}`;
    const group = groups.get(key);
    if (group) {
      group.count++;
    } else if (p.kind === "edge") {
      const edge = plan.edges.find(e => e.id === p.edge)!;
      const [x, y] = pointAt(edge.points, edge.length / 2);
      groups.set(key, { token, count: 1, x, y });
    } else {
      const node = plan.nodes.find(n => n.id === p.node)!;
      const dx = p.kind === "bin" ? -20 : p.kind === "out" ? 20 : 0;
      groups.set(key, { token, count: 1, x: node.x + dx, y: node.y + (dx ? (node.y > plan.height - 24 ? -14 : 14) : 0) });
    }
  }
  return [...groups.values()];
}

export interface Overflow {
  /** Where to write the count of tokens not drawn. */
  x: number;
  y: number;
  count: number;
}

/**
 * Whether the seed can change a run: the scheduler keeps the order within a
 * link and draws only between links that hold items at once, which happens
 * when a station reads several channels (mix, join) or a channel is read twice.
 */
export function seedMatters(graph: Trace["graph"]): boolean {
  const ins = new Map<number, number>();
  const outs = new Map<number, number>();
  for (const e of graph.edges) {
    ins.set(e.to, (ins.get(e.to) ?? 0) + 1);
    outs.set(e.from, (outs.get(e.from) ?? 0) + 1);
  }
  return [...ins.values(), ...outs.values()].some((n) => n > 1);
}

/** Stations that keep everything until their input ends, then emit what they gathered. */
const GATHER = new Set(["groupTuple", "collect", "toList"]);

/** Whether a station keeps its items until its input ends (`groupTuple`, `collect`, `toList`). */
export function gathers(kind: string | undefined): boolean {
  return kind !== undefined && GATHER.has(kind);
}

/**
 * A station that keeps what it takes: until it finds a partner (`join` and
 * `combine`, with their two inputs), or until its input ends (`gathers`).
 * `mix` also has several inputs but passes each item on at once.
 */
export function waits(layout: FlowLayout, node: number, edges: readonly TraceEdge[] = layout.edges): boolean {
  const kind = layout.nodes.find((n) => n.id === node)?.kind;
  if (gathers(kind)) return true;
  if (kind !== "join" && kind !== "combine") return false;
  return new Set(edges.filter((e) => e.to === node).map((e) => e.port)).size > 1;
}

/**
 * Positions of the tokens: queued along their link from the target end;
 * in a column under their station, the waiting ones first, then the
 * discarded ones; piled at the end of a line nobody reads. Tokens that do
 * not fit are counted, not drawn.
 */
export function placeTokens(layout: FlowLayout, tokens: readonly Token[], width: (t: Token) => number): { placed: Placed[]; overflow: Overflow[] } {
  const nodes = new Map(layout.nodes.map((n) => [n.id, n]));
  const edges = new Map(layout.edges.map((e) => [e.id, e]));
  const placed: Placed[] = [];
  const overflow: Overflow[] = [];
  const onEdge = new Map<number, Token[]>();
  const column = new Map<number, Token[]>();
  const pile = new Map<number, Token[]>();
  const push = <K>(m: Map<K, Token[]>, k: K, t: Token) => m.set(k, [...(m.get(k) ?? []), t]);
  for (const t of tokens) {
    const p = t.place;
    if (p.kind === "edge") push(onEdge, p.edge, t);
    else if (p.kind === "out") push(pile, p.node, t);
    else if (p.kind === "node" && !waits(layout, p.node)) {
      // A station that uses what it takes at once: the token sits on it for one step.
      const n = nodes.get(p.node)!;
      placed.push({ token: t, x: n.x, y: n.y });
    } else push(column, p.node, t);
  }
  for (const [id, list] of onEdge) {
    const edge = edges.get(id)!;
    const start = STATION_R + 8;
    let d = edge.length - STATION_R - 8;
    let hidden = 0;
    for (const t of [...list].sort((a, b) => a.place.slot - b.place.slot)) {
      const w = width(t);
      const centre = d - w / 2;
      if (hidden > 0 || centre - w / 2 < start) {
        hidden++;
        continue;
      }
      const [x, y] = pointAt(edge.points, centre);
      placed.push({ token: t, x, y });
      d = centre - w / 2 - GAP;
    }
    if (hidden > 0) {
      const [x, y] = pointAt(edge.points, start + 4);
      overflow.push({ x: x - 6, y: y + 24, count: hidden });
    }
  }
  const order = (t: Token): number => (t.place.kind === "bin" ? 1000 : t.place.kind === "node" ? t.place.port * 100 : 0) + t.place.slot;
  for (const [id, list] of column) {
    const n = nodes.get(id)!;
    const sorted = [...list].sort((a, b) => order(a) - order(b));
    sorted.slice(0, ROWS).forEach((t, i) => placed.push({ token: t, x: n.x + 12 + width(t) / 2, y: n.y + COLUMN_TOP + i * ROW_H }));
    if (sorted.length > ROWS) {
      const last = sorted[ROWS - 1]!;
      overflow.push({ x: n.x + 12 + width(last) + 8, y: n.y + COLUMN_TOP + (ROWS - 1) * ROW_H, count: sorted.length - ROWS });
    }
  }
  for (const [id, list] of pile) {
    // The last three, slightly offset, and how many came out.
    const n = nodes.get(id)!;
    const shown = [...list].sort((a, b) => a.place.slot - b.place.slot).slice(-3);
    shown.forEach((t, i) => placed.push({ token: t, x: n.x + STATION_R + 14 + width(t) / 2 + i * 4, y: n.y - i * 4 }));
    if (list.length > shown.length) {
      const last = shown.at(-1)!;
      overflow.push({ x: n.x + STATION_R + 14 + width(last) + (shown.length - 1) * 4 + 8, y: n.y - (shown.length - 1) * 4, count: list.length - shown.length });
    }
  }
  return { placed, overflow };
}
