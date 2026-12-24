/**
 * Talks to the simulator Web Worker. A run that takes too long (an endless
 * recursion, say) is stopped by terminating the worker, which is then
 * started again.
 */
import type { Check, Infrastructure, Launch } from "@zeroemit/levels";
import type { Diagnostic, RunResult, Trace } from "@zeroemit/sim";
import type { CheckResult } from "./checks.js";
import type { WorkerRequest, WorkerResponse } from "./sim.worker.js";
import { browserResult } from "./run-guidance.js";
import SimWorker from "./sim.worker.ts?worker";

export const RUN_TIMEOUT_S = 10;
/** A plan comes from a silent run: a short limit, it is only a preview. */
const PLAN_TIMEOUT_S = 3;

export type RunOutcome = { kind: "done"; result: RunResult; checks: CheckResult[] } | { kind: "timeout" } | { kind: "crash"; message: string };

type Pending = { resolve: (r: WorkerResponse | null) => void; timer: ReturnType<typeof setTimeout> | null };

export class SimClient {
  #worker: Worker | null = null;
  #next = 1;
  #pending = new Map<number, Pending>();

  #ensure(): Worker {
    if (this.#worker !== null) return this.#worker;
    const worker = new SimWorker();
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const pending = this.#pending.get(event.data.id);
      if (pending === undefined) return;
      this.#pending.delete(event.data.id);
      if (pending.timer !== null) clearTimeout(pending.timer);
      pending.resolve(event.data);
    };
    this.#worker = worker;
    return worker;
  }

  #restart(): void {
    this.#worker?.terminate();
    this.#worker = null;
    for (const pending of this.#pending.values()) {
      if (pending.timer !== null) clearTimeout(pending.timer);
      pending.resolve(null);
    }
    this.#pending.clear();
  }

  #send(request: WorkerRequest, timeoutMs: number | null): Promise<WorkerResponse | null> {
    const worker = this.#ensure();
    return new Promise((resolve) => {
      const timer = timeoutMs === null ? null : setTimeout(() => this.#restart(), timeoutMs);
      this.#pending.set(request.id, { resolve, timer });
      worker.postMessage(request);
    });
  }

  /** Lint diagnostics, or null when the worker was restarted meanwhile. */
  async lint(code: string): Promise<Diagnostic[] | null> {
    const response = await this.#send({ id: this.#next++, type: "lint", code }, null);
    return response?.type === "lint" ? response.diagnostics : null;
  }

  /** The plan of the network, wired by a silent run; null when it timed out or crashed. */
  async plan(code: string, files: Record<string, string>, seed: number, launch?: Launch, infrastructure?: Infrastructure): Promise<Trace["graph"] | null> {
    const response = await this.#send({ id: this.#next++, type: "plan", code, files, seed, ...(launch === undefined ? {} : { launch }), ...(infrastructure === undefined ? {} : { infrastructure }) }, PLAN_TIMEOUT_S * 1000);
    return response?.type === "plan" ? response.graph : null;
  }

  async run(code: string, files: Record<string, string>, seed: number, checks: Check[], launch?: Launch, infrastructure?: Infrastructure): Promise<RunOutcome> {
    const response = await this.#send({ id: this.#next++, type: "run", code, files, seed, checks, ...(launch === undefined ? {} : { launch }), ...(infrastructure === undefined ? {} : { infrastructure }) }, RUN_TIMEOUT_S * 1000);
    if (response === null) return { kind: "timeout" };
    if (response.type === "crash") return { kind: "crash", message: response.message };
    if (response.type !== "run") return { kind: "crash", message: "unexpected response" };
    return { kind: "done", result: browserResult(response.result), checks: response.checks };
  }
}
