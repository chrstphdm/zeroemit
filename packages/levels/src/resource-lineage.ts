interface Emission {
  readonly node?: number;
  readonly parents?: readonly number[];
  readonly value?: { data: unknown };
}

// The transformation must lie on a path from the producer to this resource.
// A matching operator on an unrelated input is not sufficient.
export function viaOperator(
  emits: ReadonlyMap<number, Emission>,
  kinds: ReadonlyMap<number, string>,
  item: number,
  producer: number,
  operator: "first" | "flatten",
  token?: string,
): boolean {
  const pending = [{ id: item, found: false }];
  const seen = [new Set<number>(), new Set<number>()] as const;
  while (pending.length) {
    const { id, found } = pending.pop()!;
    if (id === producer) {
      if (found) return true;
      continue;
    }
    const visited = seen[found ? 1 : 0];
    if (visited.has(id)) continue;
    visited.add(id);
    const event = emits.get(id);
    if (!event || event.node === undefined) continue;
    const matched = found || (kinds.get(event.node) === operator &&
      (token === undefined || event.value?.data === token));
    for (const parent of event.parents ?? []) pending.push({ id: parent, found: matched });
  }
  return false;
}
