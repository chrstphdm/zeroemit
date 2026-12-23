import type { Trace, TraceEvent } from "@zeroemit/sim";

type Emission = Extract<TraceEvent, { type: "emit" }>;

/** Follow individual values, not just graph edges. A sibling branch may never emit.
 * Use an iterative walk so a long chain or a shared parent stays bounded. */
export function lineage(trace: Trace) {
  const kinds = new Map(trace.graph.nodes.map(node => [node.id, node.kind]));
  const emitted = new Map<number, Emission>();
  const views: Extract<TraceEvent, { type: "view" }>[] = [];
  for (const event of trace.events) {
    if (event.type === "emit") emitted.set(event.item, event);
    if (event.type === "view") views.push(event);
  }

  function ancestors(item: number): Emission[] {
    const found: Emission[] = [];
    const pending = [item];
    const seen = new Set<number>();
    while (pending.length) {
      const current = pending.pop()!;
      if (seen.has(current)) continue;
      seen.add(current);
      const event = emitted.get(current);
      if (!event) continue;
      found.push(event);
      for (const parent of event.parents) pending.push(parent);
    }
    return found;
  }
  return { views, ancestors, kind: (node: number) => kinds.get(node) };
}
