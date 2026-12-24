/** Match the required fields on the same file as the expected contents. */
type Metadata = Readonly<Record<string, string>>;
export interface TaskOutputFile { readonly path: string; readonly content: string; readonly output?: string; readonly metadata?: Metadata }
export interface TaskOutputSpec { readonly name: string; readonly contents: readonly string[]; readonly emit?: string; readonly metadata?: readonly Metadata[] }

function hasFields(expected: Metadata | undefined, actual: Metadata | undefined): boolean {
  return !!expected && !!actual && Object.entries(expected).every(([key, value]) =>
    Object.hasOwn(actual, key) && actual[key] === value);
}

/** Linked tasks must preserve the whole record, including user-defined fields. */
export function equalMeta(a: Metadata | undefined, b: Metadata | undefined): boolean {
  return !!a && !!b && Object.keys(a).length === Object.keys(b).length && hasFields(a, b);
}

export function compareTaskOutputs(spec: TaskOutputSpec, files: readonly TaskOutputFile[]) {
  const pool = files.filter(f => f.path.split("/").at(-1) === spec.name);
  // Two identical files can both match a partial record. Allow an earlier match
  // to move to another slot rather than depending on task completion order.
  const owner = new Map<number, number>();
  function assign(index: number, seen: Set<number>): boolean {
    for (const [slot, file] of pool.entries()) {
      if (seen.has(slot) || file.content !== spec.contents[index] ||
          (spec.emit !== undefined && file.output !== spec.emit) ||
          (spec.metadata && !hasFields(spec.metadata[index], file.metadata))) continue;
      seen.add(slot);
      const previous = owner.get(slot);
      if (previous !== undefined && !assign(previous, seen)) continue;
      owner.set(slot, index);
      return true;
    }
    return false;
  }
  for (const index of spec.contents.keys()) assign(index, new Set());
  const expected = spec.contents.length, actual = pool.length;
  return { ok: owner.size === expected && actual === expected, matched: owner.size, expected, actual };
}
