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
  /** Simulated instant of its end (ms); only the policies with a clock read it. */
  readonly finishAt: number;
}

/** Chooses which task in flight finishes next. */
export interface CompletionPolicy {
  /** Number of tasks in flight. */
  readonly size: number;
  /** Simulated time (ms) of the last end delivered; 0 for the policy without a clock. */
  readonly now: number;
  add(task: RunningTask): void;
  /** Removes and returns the next task to finish; undefined when none is in flight. */
  next(): RunningTask | undefined;
}

/** The order of the ends is drawn from the seed: uniform among the tasks in flight. */
export class SeededCompletion implements CompletionPolicy {
  private readonly inFlight: RunningTask[] = [];

  constructor(private readonly random: () => number) {}

  readonly now = 0;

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

/**
 * A simulated clock (ADR 0029): the task that ends next is the one with the earliest
 * simulated end; tasks that end at the same instant are ordered by the seed. The time
 * is the game's, never a measure (see `SIMULATED_TASK_MS`).
 */
export class SimulatedCompletion implements CompletionPolicy {
  private readonly inFlight: RunningTask[] = [];
  private clock = 0;

  constructor(private readonly random: () => number) {}

  get now(): number {
    return this.clock;
  }

  get size(): number {
    return this.inFlight.length;
  }

  add(task: RunningTask): void {
    this.inFlight.push(task);
  }

  next(): RunningTask | undefined {
    if (this.inFlight.length === 0) return undefined;
    const earliest = Math.min(...this.inFlight.map((t) => t.finishAt));
    const ties = this.inFlight.filter((t) => t.finishAt === earliest);
    const chosen = ties[Math.floor(this.random() * ties.length)]!;
    this.inFlight.splice(this.inFlight.indexOf(chosen), 1);
    this.clock = earliest;
    return chosen;
  }
}

/**
 * How long a task takes in the simulated world, until a level declares it: one simulated
 * second for every task. A game duration, not a measure of anything.
 */
export const SIMULATED_TASK_MS = 1000;

/**
 * Aggregate resources of the simulated workstation or queue: CPUs and
 * memory in bytes, taken by the tasks that run and given back when they end. Processes
 * that wait for resources register a wake-up, called in registration order when a task ends.
 */
export class ResourcePool {
  private inFlight = 0;
  private usedCpus = 0;
  private usedMemory = 0;
  private readonly waiters: (() => void)[] = [];

  constructor(
    readonly cpus: number,
    readonly memory: number,
    readonly model: "local" | "slurm" = "local",
    /** Simulated working set in bytes. Zero preserves the reservation-only model. */
    readonly minimumTaskMemory = 0,
    /** Nextflow's grid default is 100 tasks across all processes. Zero removes only this limit. */
    readonly queueSize = model === "slurm" ? 100 : 0,
  ) {}

  fits(cpus: number, memory: number): boolean {
    return (this.queueSize === 0 || this.inFlight < this.queueSize) &&
      this.usedCpus + cpus <= this.cpus && this.usedMemory + memory <= this.memory;
  }

  acquire(cpus: number, memory: number): void {
    this.inFlight++;
    this.usedCpus += cpus;
    this.usedMemory += memory;
  }

  release(cpus: number, memory: number): void {
    this.inFlight--;
    this.usedCpus -= cpus;
    this.usedMemory -= memory;
  }

  onRelease(wake: () => void): void {
    this.waiters.push(wake);
  }

  wake(): void {
    for (const wake of this.waiters) wake();
  }
}

export class Scheduler {
  constructor(
    private readonly policy: CompletionPolicy,
    /** The resources of the simulation; null when the level declares none (tasks are not limited). */
    readonly resources: ResourcePool | null = null,
  ) {}

  /** Simulated time (ms); always 0 without a clock. */
  get now(): number {
    return this.policy.now;
  }

  /** A task starts: its end will be delivered by `finishNext`, `durationMs` of simulated time after now. */
  submit(complete: () => void, durationMs = 0): void {
    this.policy.add({ complete, finishAt: this.policy.now + durationMs });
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
