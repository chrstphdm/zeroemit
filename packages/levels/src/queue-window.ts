import type { Check } from "./schema.js";

type Schedule = {
  readonly events: readonly { readonly phase: string; readonly time?: number; readonly task?: number }[];
  readonly taskSettings?: Readonly<Record<number, Readonly<Record<string, unknown>>>>;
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

/** Reserved CPU time on the simulated clock, including unsuccessful attempts.
 * Pair each attempt with its own start and resolved settings within its process. */
export function queueCpuMilliseconds(schedules: readonly Schedule[]): number | null {
  let total = 0;
  for (const { events, taskSettings } of schedules) {
    if (!taskSettings) return null;
    const starts = new Map<number, number>();
    const ended = new Set<number>();
    let last = 0;
    for (const { task, time, phase } of events) {
      if (task === undefined || !Number.isSafeInteger(task) || task < 1 ||
          time === undefined || !Number.isSafeInteger(time) || time < last) return null;
      last = time;
      if (phase === "start") {
        if (starts.has(task)) return null;
        starts.set(task, time);
        continue;
      }
      const start = starts.get(task);
      const settings = taskSettings[task];
      if ((phase !== "finish" && phase !== "error") || ended.has(task) ||
          start === undefined || time <= start || !Object.hasOwn(taskSettings, task) ||
          settings === null || typeof settings !== "object" || Array.isArray(settings)) return null;
      // The scheduler reserves one core when no cpus directive was supplied.
      const cpus = Object.hasOwn(settings, "cpus") ? settings["cpus"] : 1;
      if (typeof cpus !== "number" || !Number.isSafeInteger(cpus) || cpus < 1) return null;
      total += (time - start) * cpus;
      if (!Number.isSafeInteger(total)) return null;
      ended.add(task);
    }
    if (starts.size !== ended.size || ended.size !== Object.keys(taskSettings).length) return null;
  }
  return total || null;
}

export function checkQueueWindow(
  rule: Extract<Check, { queue_window: unknown }>["queue_window"],
  limit: number | undefined,
  schedules: readonly Schedule[],
) {
  const { tasks, peak, milliseconds, timed } = queueMetrics(schedules);
  if (rule.max_cpu_ms !== undefined) {
    const cpu = queueCpuMilliseconds(schedules);
    if (cpu === null || cpu > rule.max_cpu_ms) return false;
  }
  // An absent or unlimited setting cannot guarantee the team's quota, even
  // if another resource happens to cap concurrency on this particular run.
  return timed && limit !== undefined && limit > 0 && limit <= rule.max_in_flight &&
    peak > 0 && peak <= limit && tasks === rule.completed && milliseconds <= rule.deadline_ms;
}
