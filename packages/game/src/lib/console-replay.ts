import type { Trace } from "@zeroemit/sim";

export interface ConsoleProjection {
  count: number;
  pending: boolean;
  partial: boolean;
  errorVisible: boolean;
}

/** Build once per run. Cursor -1 means no event has been observed.
 * Never infer output from the token text or expose unrecorded lines as events.
 */
export function consoleTimeline(trace: Trace, stdout: readonly string[], viewLines: readonly string[]) {
  const counts = [0];
  let count = 0;
  let valid = trace.schemaVersion === 2;
  let errorAt = Infinity;
  for (const [index, event] of trace.events.entries()) {
    if (event.step !== index) valid = false;
    if (valid && (event.type === "view" || event.type === "println")) {
      const n = event.count;
      if (event.stdout !== count || n === undefined || !Number.isInteger(n) || n < 1 || count + n > stdout.length ||
        (event.type === "view" && stdout.slice(count, count + n).join("\n") !== viewLines[event.index])) valid = false;
      else count += n;
    }
    if (valid && event.type === "error") errorAt = index;
    counts.push(count);
  }
  const partial = trace.truncated || !valid || count !== stdout.length;
  return (cursor: number): ConsoleProjection => {
    const end = Math.max(-1, Math.min(trace.events.length - 1, Math.trunc(cursor)));
    return {
      count: counts[end + 1]!,
      pending: end < trace.events.length - 1,
      partial,
      errorVisible: end >= errorAt,
    };
  };
}
