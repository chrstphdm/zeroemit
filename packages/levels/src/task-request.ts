import type { Check } from "./schema.js";
type Request = Extract<Check, { task_request: unknown }>["task_request"];
interface Scheduled {
  readonly process: string;
  readonly taskSettings: Readonly<Record<number, Readonly<Record<string, unknown>>>>;
  readonly events: readonly { readonly task: number; readonly phase: string }[];
}

/** Compare resolved settings for each completed task, never script text or elapsed time. */
export function checkTaskRequest(request: Request, schedules: readonly Scheduled[]) {
  let total = 0, matched = 0;
  for (const schedule of schedules) {
    if (schedule.process !== request.process) continue;
    for (const event of schedule.events) {
      if (event.phase !== "finish") continue;
      total++;
      const settings = schedule.taskSettings[event.task];
      if (settings?.["cpus"] === request.cpus && settings["memory"] === request.memory_bytes &&
          settings["time"] === request.time_ms && settings["queue"] === request.queue) matched++;
    }
  }
  return { ok: total > 0 && matched === total, total, matched };
}

/** One original task must fail, then its retry must complete. A single
 * oversized reservation or a second independent task is not a retry. */
export function checkTaskRetry(rule: Extract<Check, { task_retry: unknown }>["task_retry"], schedules: readonly Scheduled[]) {
  const relevant = schedules.filter(s => s.process === rule.process);
  const events = relevant.flatMap(s => s.events);
  const attempts = events.filter(e => e.phase === "start").length;
  const [first, failed, second, finished] = events;
  const settings = relevant[0]?.taskSettings;
  const before = first && settings?.[first.task];
  const after = second && settings?.[second.task];
  const ok = relevant.length === 1 && attempts === rule.attempts && events.length === 4 &&
    first?.phase === "start" && failed?.phase === "error" && first.task === failed.task &&
    second?.phase === "start" && finished?.phase === "finish" && second.task === finished.task &&
    first.task !== second.task && before?.["attempt"] === 1 && after?.["attempt"] === 2 &&
    before["memory"] === rule.initial_memory_bytes && after["memory"] === rule.final_memory_bytes;
  return { ok, attempts };
}
