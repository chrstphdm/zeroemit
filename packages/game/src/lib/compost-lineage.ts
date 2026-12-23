import type { RunResult } from "@zeroemit/sim";

/** The station verifies the culture id. The trace distinguishes an id read
 * from the prepared culture from a player-created copy on a separate channel. */
export function hasPreparedCulture(run: RunResult): boolean {
  const files = run.producedFiles ?? [];
  const stock = files.find((file) => file.path.endsWith("/compost.json"));
  if (!stock) return true;
  const culture = files.find((file) => file.path.endsWith("/culture.json"));
  if (run.trace.truncated || culture?.item === undefined || stock.item === undefined || !stock.resource) return false;
  const events = new Map(run.trace.events.filter((e) => e.type === "emit").map((e) => [e.item, e]));
  const token = stock.resource.item;
  if (!events.get(stock.item)?.parents.includes(token) || events.get(token)?.value.data !== stock.resource.value)
    return false;

  const seen = new Set<number>();
  const pending = [token];
  while (pending.length) {
    const item = pending.pop()!;
    if (item === culture.item) return true;
    if (seen.has(item)) continue;
    seen.add(item);
    pending.push(...(events.get(item)?.parents ?? []));
  }
  return false;
}
