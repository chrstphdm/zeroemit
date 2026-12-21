import { equalMeta } from "./task-outputs.js";

/** A link must be an actual input path and a delivered ancestor, not a matching filename. */
export interface TaskLinkSpec {
  readonly from: string;
  readonly output: string;
  readonly to: string;
  readonly count: number;
}
interface LinkFile {
  readonly path: string;
  readonly input: string;
  readonly process: string;
  readonly item?: number;
  readonly metadata?: Readonly<Record<string, string>>;
}
interface LinkTrace {
  readonly truncated: boolean;
  readonly graph: {
    readonly nodes: readonly { id: number; kind: string }[];
    readonly edges: readonly { id: number; to: number; port: number }[];
  };
  readonly events: readonly {
    type: string;
    node?: number;
    edge?: number;
    item?: number;
    parents?: readonly number[];
    value?: { data: unknown };
  }[];
}
export function checkTaskLink(
  spec: TaskLinkSpec,
  files: readonly LinkFile[],
  trace: LinkTrace,
): { ok: boolean; linked: number; expected: number } {
  const source = files.filter((f) => f.process === spec.from && f.path.split("/").at(-1) === spec.output);
  const downstream = files.filter((f) => f.process === spec.to);
  const paths = new Map(source.map((f) => [f.path, f]));
  const emitted = new Map(trace.events.filter((e) => e.type === "emit" && e.item !== undefined).map((e) => [e.item!, e]));
  const nodes = new Map(trace.graph.nodes.map((n) => [n.id, n.kind]));
  const inputEdges = new Set(trace.graph.edges.filter((e) => e.port === 0 && nodes.get(e.to) === spec.to).map((e) => e.id));
  const deliveries = new Set(
    trace.events.filter((e) => e.type === "deliver" && e.edge !== undefined && inputEdges.has(e.edge)).map((e) => e.item),
  );
  function ancestor(item: number, root: number, seen = new Set<number>()): boolean {
    if (item === root) return true;
    if (seen.has(item)) return false;
    seen.add(item);
    return emitted.get(item)?.parents?.some((p) => ancestor(p, root, seen)) ?? false;
  }
  function matchesPath(data: unknown, path: string): boolean {
    if (Array.isArray(data)) return data.some((v) => matchesPath(v, path));
    if (typeof data !== "object" || data === null || !("path" in data)) return false;
    return data.path === path || data.path === path.replace(/^\/launch\//, "");
  }
  // Several outputs may belong to one task. Each input must correspond
  // to exactly one downstream task directory, and vice versa.
  const used = new Map<string, string>();
  const outputs = new Set<string>();
  let valid = !trace.truncated && source.length === spec.count && paths.size === source.length;
  for (const file of downstream) {
    const upstream = paths.get(file.input);
    const item = upstream?.item;
    const parent = item === undefined ? undefined : emitted.get(item);
    const event = file.item === undefined ? undefined : emitted.get(file.item);
    if (
      !upstream ||
      item === undefined ||
      parent?.node === undefined ||
      nodes.get(parent.node) !== spec.from ||
      !matchesPath(parent.value?.data, upstream.path) ||
      event?.node === undefined ||
      nodes.get(event.node) !== spec.to ||
      !matchesPath(event.value?.data, file.path) ||
      !event.parents?.some((x) => deliveries.has(x) && ancestor(x, item)) ||
      ((upstream.metadata !== undefined || file.metadata !== undefined) && !equalMeta(upstream.metadata, file.metadata))
    ) {
      valid = false;
      continue;
    }
    const directory = file.path.slice(0, file.path.lastIndexOf("/"));
    if (outputs.has(file.path) || (used.has(file.input) && used.get(file.input) !== directory)) valid = false;
    outputs.add(file.path);
    used.set(file.input, directory);
  }
  const ok = valid && used.size === spec.count && new Set(used.values()).size === spec.count;
  return { ok, linked: used.size, expected: spec.count };
}
