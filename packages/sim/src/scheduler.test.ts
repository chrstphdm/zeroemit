import { describe, expect, it } from "vitest";
import { seededRandom } from "./runtime/dataflow.js";
import { Scheduler, SeededCompletion } from "./runtime/scheduler.js";

describe("scheduler with the seeded completion policy", () => {
  it("finishes the tasks in flight in the order the seed draws, as the network did before", () => {
    for (const seed of [0, 1, 2, 7]) {
      const finished: number[] = [];
      const scheduler = new Scheduler(new SeededCompletion(seededRandom(seed)));
      for (const id of [0, 1, 2, 3, 4]) scheduler.submit(() => finished.push(id));
      // The former loop: one draw per end, among the tasks still in flight.
      const random = seededRandom(seed);
      const left = [0, 1, 2, 3, 4];
      const expected: number[] = [];
      while (left.length > 0) expected.push(left.splice(Math.floor(random() * left.length), 1)[0]!);
      while (scheduler.busy) expect(scheduler.finishNext()).toBe(true);
      expect(scheduler.finishNext()).toBe(false);
      expect(finished).toEqual(expected);
    }
  });
});
