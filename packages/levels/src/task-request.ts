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
