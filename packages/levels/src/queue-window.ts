import type { Check } from "./schema.js";

type Schedule = {
  readonly events: readonly { readonly phase: string; readonly time?: number }[];
};

/** Aggregate all processes on the same simulated clock. A slot released at
 * time t can be reused at t without increasing peak occupancy. */
export function queueMetrics(schedules: readonly Schedule[]) {
  const events = schedules.flatMap(s => s.events);
  let active = 0, peak = 0, milliseconds = 0, tasks = 0;
  let timed = events.length > 0;
  for (const event of events.sort((a, b) => (a.time ?? 0) - (b.time ?? 0) ||
      Number(a.phase === "start") - Number(b.phase === "start"))) {
    active += event.phase === "start" ? 1 : -1;
    peak = Math.max(peak, active);
    if (event.time === undefined || !Number.isSafeInteger(event.time) || event.time < 0 || active < 0) timed = false;
    milliseconds = Math.max(milliseconds, event.time ?? 0);
    if (event.phase === "finish") tasks++;
  }
  return { tasks, peak, milliseconds, timed: timed && active === 0 };
}

export function checkQueueWindow(
  rule: Extract<Check, { queue_window: unknown }>["queue_window"],
  limit: number | undefined,
  schedules: readonly Schedule[],
) {
  const { tasks, peak, milliseconds, timed } = queueMetrics(schedules);
  // An absent or unlimited setting cannot guarantee the team's quota, even
  // if another resource happens to cap concurrency on this particular run.
  return timed && limit !== undefined && limit > 0 && limit <= rule.max_in_flight &&
    peak > 0 && peak <= limit && tasks === rule.completed && milliseconds <= rule.deadline_ms;
}
