/**
 * The simulator, off the main thread: lint while the player types, run on
 * demand. Messages are plain JSON (structured clone).
 */
import type { Check, Infrastructure, Launch } from "@zeroemit/levels";
import { lintScript, run, type Diagnostic, type RunResult, type Trace } from "@zeroemit/sim";
import { executeStationTask } from "@zeroemit/stations";
import { evaluateChecks, type CheckResult } from "./checks.js";

export type WorkerRequest =
  | { id: number; type: "lint"; code: string }
  | { id: number; type: "run"; code: string; files: Record<string, string>; seed: number; checks: Check[]; launch?: Launch; infrastructure?: Infrastructure }
  | { id: number; type: "plan"; code: string; files: Record<string, string>; seed: number; launch?: Launch; infrastructure?: Infrastructure };

export type WorkerResponse =
  | { id: number; type: "lint"; diagnostics: Diagnostic[] }
  | { id: number; type: "run"; result: RunResult; checks: CheckResult[] }
  | { id: number; type: "plan"; graph: Trace["graph"] }
  | { id: number; type: "crash"; message: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  let response: WorkerResponse;
  try {
    if (request.type === "lint") {
      response = { id: request.id, type: "lint", diagnostics: lintScript(request.code).diagnostics };
    } else if (request.type === "plan") {
      // The plan of the network is wired by running the workflow body; only the plan is sent back.
      response = { id: request.id, type: "plan", graph: run(request.code, { files: request.files, seed: request.seed, taskExecutor: executeStationTask, ...(request.launch === undefined ? {} : { launch: request.launch }), ...(request.infrastructure === undefined ? {} : { infrastructure: request.infrastructure }) }).trace.graph };
    } else {
      const result = run(request.code, { files: request.files, seed: request.seed, taskExecutor: executeStationTask, ...(request.launch === undefined ? {} : { launch: request.launch }), ...(request.infrastructure === undefined ? {} : { infrastructure: request.infrastructure }) });
      const checks = evaluateChecks(request.checks, lintScript(request.code).script, result, request.files);
      response = { id: request.id, type: "run", result, checks };
    }
  } catch (error) {
    // A simulator bug or a stack overflow (deep recursion): report it, never hang.
    response = { id: request.id, type: "crash", message: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(response);
};
