/**
 * The scheduler of the simulated tasks (ADR 0029).
 *
 * A task that the process admitted is submitted here; the network asks for the
 * next one to finish when no dataflow message is ready. WHICH task finishes
 * next is the policy's decision:
 *
 * - `SeededCompletion`, the policy of every level today: the order of the
 *   ends of the tasks in flight is drawn from the seed, without any clock or
 *   resource. It is exactly what `Network` did before this module, draw for
 *   draw, so that the act 4 and the trace v2 do not move (fingerprints in
 *   `conformance/scheduler-fingerprints.json`);
 * - the policies with a simulated clock and resources come with the level field
 *   `infrastructure` (ADR 0028) and are never used without it.
 */

/** A task in flight: what to run when the scheduler lets it finish. */
export interface RunningTask {
  readonly complete: () => void;
}

/** Chooses which task in flight finishes next. */
export interface CompletionPolicy {
  /** Number of tasks in flight. */
  readonly size: number;
  add(task: RunningTask): void;
  /** Removes and returns the next task to finish; undefined when none is in flight. */
  next(): RunningTask | undefined;
}

/** The order of the ends is drawn from the seed: uniform among the tasks in flight. */
export class SeededCompletion implements CompletionPolicy {
  private readonly inFlight: RunningTask[] = [];

  constructor(private readonly random: () => number) {}

  get size(): number {
    return this.inFlight.length;
  }

  add(task: RunningTask): void {
    this.inFlight.push(task);
  }

  next(): RunningTask | undefined {
    if (this.inFlight.length === 0) return undefined;
    const index = Math.floor(this.random() * this.inFlight.length);
    return this.inFlight.splice(index, 1)[0];
  }
}

export class Scheduler {
  constructor(private readonly policy: CompletionPolicy) {}

  /** A task starts: its end will be delivered by `finishNext`. */
  submit(complete: () => void): void {
    this.policy.add({ complete });
  }

  /** True while a task is in flight. */
  get busy(): boolean {
    return this.policy.size > 0;
  }

  /** Lets the next task finish; false when none is in flight. */
  finishNext(): boolean {
    const task = this.policy.next();
    if (task === undefined) return false;
    task.complete();
    return true;
  }
}
