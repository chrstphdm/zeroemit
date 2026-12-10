/**
 * The simulator, off the main thread: lint while the player types, run on
 * demand. Messages are plain JSON (structured clone).
 */
import type { Check } from "@zeroemit/levels";
import { lintScript, run, type Diagnostic, type RunResult } from "@zeroemit/sim";
import { evaluateChecks, type CheckResult } from "./checks.js";

export type WorkerRequest =
  | { id: number; type: "lint"; code: string }
  | { id: number; type: "run"; code: string; files: Record<string, string>; seed: number; checks: Check[] };

export type WorkerResponse =
  | { id: number; type: "lint"; diagnostics: Diagnostic[] }
  | { id: number; type: "run"; result: RunResult; checks: CheckResult[] }
  | { id: number; type: "crash"; message: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  let response: WorkerResponse;
  try {
    if (request.type === "lint") {
      response = { id: request.id, type: "lint", diagnostics: lintScript(request.code).diagnostics };
    } else {
      const result = run(request.code, { files: request.files, seed: request.seed });
      const checks = evaluateChecks(request.checks, lintScript(request.code).script, result);
      response = { id: request.id, type: "run", result, checks };
    }
  } catch (error) {
    // A simulator bug or a stack overflow (deep recursion): report it, never hang.
    response = { id: request.id, type: "crash", message: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(response);
};
