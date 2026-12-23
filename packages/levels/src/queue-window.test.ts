import { describe, expect, it } from "vitest";
import { checkQueueWindow, queueCpuMilliseconds } from "./queue-window.js";

const start = { phase: "start", task: 1, time: 0 };
const finish = { phase: "finish", task: 1, time: 1000 };
const first = { events: [start, finish], taskSettings: { 1: {} } };
const window = { max_in_flight: 2, completed: 2, deadline_ms: 1500 };

describe("simulated CPU budget", () => {
  it("counts parallel processes separately, including failed attempts and default reservations", () => {
    const retry = {
      events: [start, { phase: "error", task: 1, time: 500 },
        { phase: "start", task: 2, time: 500 }, { phase: "finish", task: 2, time: 1500 }],
      taskSettings: { 1: { cpus: 2 }, 2: { cpus: 3 } },
    };
    const schedules = [first, retry];
    expect(queueCpuMilliseconds(schedules)).toBe(1000 + 500 * 2 + 1000 * 3);
    expect(checkQueueWindow({ ...window, max_cpu_ms: 5000 }, 2, schedules)).toBe(true);
    expect(checkQueueWindow({ ...window, max_cpu_ms: 4999 }, 2, schedules)).toBe(false);
  });

  it("requires complete settings only if a budget was specified", () => {
    const schedules = [{ events: [start, finish] }];
    const rule = { ...window, completed: 1 };
    expect(checkQueueWindow(rule, 1, schedules)).toBe(true);
    expect(checkQueueWindow({ ...rule, max_cpu_ms: 1000 }, 1, schedules)).toBe(false);
    expect(queueCpuMilliseconds([])).toBeNull();
    expect(queueCpuMilliseconds([{ ...first, taskSettings: {} }])).toBeNull();
    expect(queueCpuMilliseconds([{ ...first, taskSettings: { 1: {}, 2: {} } }])).toBeNull();
  });

  it("rejects mismatched, repeated, non-timed and out-of-order events", () => {
    for (const events of [
      [start], [finish], [finish, start], [start, start, finish], [start, finish, finish],
      [start, { ...finish, task: 2 }], [start, { ...finish, phase: "unknown" }],
      [{ ...start, time: -1 }, finish], [start, { ...finish, time: 0 }],
      [start, { ...finish, time: 0.5 }], [start, { phase: "finish", task: 1 }],
    ]) expect(queueCpuMilliseconds([{ ...first, events }])).toBeNull();
  });

  it("rejects invalid CPU settings and unsafe totals", () => {
    for (const cpus of [0, -1, null, 2.5, "1", NaN, Number.MAX_SAFE_INTEGER]) {
      expect(queueCpuMilliseconds([{ ...first, taskSettings: { 1: { cpus } } }])).toBeNull();
    }
    const huge = { ...first, events: [start, { ...finish, time: Number.MAX_SAFE_INTEGER }] };
    expect(queueCpuMilliseconds([huge, first])).toBeNull();
  });
});
