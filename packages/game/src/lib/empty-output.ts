import type { RunResult, TraceEdge } from "@zeroemit/sim";
import { t, type Lang } from "./i18n.js";

/** Only explain the completed, silent run. Follow empty links back from view:
 * unrelated branches and a source recovered by ifEmpty cannot explain it. */
export function emptyOutputHint(result: RunResult, lang: Lang): string | null {
  const { graph, events, truncated, schemaVersion } = result.trace;
  if (result.status !== "success" || result.stdout.length || truncated || schemaVersion !== 2) return null;

  const incoming = new Map<number, TraceEdge[]>();
  const outgoing = new Set<number>();
  for (const edge of graph.edges) {
    outgoing.add(edge.from);
    const inputs = incoming.get(edge.to) ?? [];
    inputs.push(edge);
    incoming.set(edge.to, inputs);
  }

  const emitted = new Set<number>();
  const closed = new Set<number>();
  const deliveries = new Map<number, number>();
  const discarded = new Map<number, number>();
  for (const event of events) {
    if (event.type === "emit") emitted.add(event.node);
    if (event.type === "close") closed.add(event.edge);
    if (event.type === "deliver") deliveries.set(event.edge, (deliveries.get(event.edge) ?? 0) + 1);
    if (event.type === "discard" && (event.reason === "map-null" || event.reason === "filter")) {
      discarded.set(event.node, (discarded.get(event.node) ?? 0) + 1);
    }
  }

  const silent = new Set(graph.nodes.filter(node => node.kind === "view").map(node => node.id));
  if (!silent.size) {
    return graph.nodes.some(node => emitted.has(node.id) && !outgoing.has(node.id))
      ? t(lang, "channelNoView") : null;
  }

  // Set iteration visits newly added predecessors once, including shared sources.
  for (const id of silent) {
    for (const edge of incoming.get(id) ?? []) {
      if (closed.has(edge.id) && !deliveries.has(edge.id) && !emitted.has(edge.from)) silent.add(edge.from);
    }
  }

  const kinds = new Map(graph.nodes.map(node => [node.id, node.kind]));
  for (const { id, kind, line } of graph.nodes) {
    if (!silent.has(id) || line < 1) continue;
    if (kind === "fromPath") {
      const feedsTask = graph.edges.some(edge => edge.from === id && silent.has(edge.to) &&
        result.taskSchedules?.some(s => s.process === kinds.get(edge.to)));
      return t(lang, feedsTask ? "emptyTaskSource" : "emptyPathSource", { line });
    }
    const input = incoming.get(id)?.[0];
    const n = discarded.get(id);
    if (!input || !n || !closed.has(input.id) || deliveries.get(input.id) !== n) continue;
    if (kind === "filter") return t(lang, "emptyFilter", { line, n });
    if (kind === "map") {
      return t(lang, kinds.get(input.from) === "splitCsv" ? "emptyCsvMap" : "emptyMap", { line, n });
    }
  }
  return null;
}
