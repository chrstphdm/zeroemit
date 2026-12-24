import type { CheckResult } from "./checks.js";

type Lines = Extract<CheckResult, { kind: "lines" }>;

/** Display-only pairing of labelled rows. Never infer a match from duplicates
 * or change a check's verdict. Ordered comparisons already have a counterpart. */
export function lineFeedback(result: Lines, actual: readonly string[]): Lines {
  if (result.ok || !result.unordered || !result.extra) return result;
  const key = (text: string) => /^([^:\s]+): /.exec(text)?.[1];
  function unique(rows: readonly string[]) {
    const byKey = new Map<string, string | null>();
    for (const row of rows) {
      const id = key(row);
      if (id) byKey.set(id, byKey.has(id) ? null : row);
    }
    return byKey;
  }
  const expected = unique(result.lines.map(line => line.want));
  const observed = unique(actual);
  let paired = 0;
  const lines = result.lines.map(line => {
    const id = key(line.want);
    if (!id || line.ok || line.got !== null || !expected.get(id)) return line;
    const got = observed.get(id);
    if (!got) return line;
    paired++;
    return { ...line, got };
  });
  return { ...result, lines, extra: result.extra - paired };
}
