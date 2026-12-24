import type { RunError, RunResult } from "@zeroemit/sim";
import { channelDiagnostic } from "./channel-diagnostics.js";
import type { UiKey } from "./i18n.js";

// The simulator also serves clients that can switch to a local runner.
// Browser missions have no such route. Keep the error location and replay in sync.
export function browserResult(result: RunResult): RunResult {
  const error = result.error;
  if (error?.kind !== "unsupported") return result;
  const message = channelDiagnostic(error) ?? error.message.replace(/: play this level in local mode$/, "");
  if (message === error.message) return result;
  const events = result.trace.events.map(event =>
    event.type === "error" && event.message === error.message ? { ...event, message } : event);
  return { ...result, error: { ...error, message }, trace: { ...result.trace, events } };
}

export function runHint(error: RunError, code: string): UiKey {
  if (error.kind === "simulation") return "queueError";
  if (error.kind === "script" && error.message.startsWith("Input tuple does not match tuple declaration in process ")) {
    return "pathInsteadOfTuple";
  }
  if (error.kind === "script" && error.message.startsWith("Missing output file(s) '") &&
      error.message.endsWith("expected by process 'SIEVE'")) return "taskOutputFile";
  if (error.kind === "script" && error.message.startsWith("station: cannot read '")) return "taskInputFile";
  if (error.kind !== "unsupported") return /on null object/.test(error.message) ? "explainNull" : "explainScript";
  if (/ (on|and) a null\b/.test(error.message)) return "unsupportedNull";
  if (error.message.startsWith("The directive `maxForks` with a value that is not a literal")) return "maxForksLiteral";
  if (error.message.startsWith("A module not supplied by this level (")) return "missingModule";

  // Some refusals cover unrelated mistakes. Check the reported call or
  // declaration before suggesting a change to the supplied workflow.
  if (error.line > 0 && error.column > 0) {
    const lines = code.split("\n");
    const line = [...(lines[error.line - 1] ?? "")];
    const at = line.slice(error.column - 1).join("");
    if (error.message.startsWith("Process calls without the required channels") &&
        /^BIOREMEDIATE\s*\(\s*readings\s*,\s*culture\s*,\s*threshold\s*\)/.test(at) &&
        lines.slice(0, error.line - 1).some(l => /^\s*threshold\s*=\s*\d+\s*(?:\/\/.*)?$/.test(l))) {
      return "sharedThreshold";
    }
    if (error.message.startsWith("Process forms other than") && /^process\s+SIEVE\b/.test(at)) {
      const body = lines.slice(error.line).join("\n").split(/^[ \t]*\}/m, 1)[0]!;
      if (/^\s*path\s+reading\b/m.test(body) && /^\s*station\s+sieve\s+--in\s+\$\{reading\.name\}/m.test(body)) {
        return "pathInterpolation";
      }
    }
    if (error.message.startsWith("`collect` with a closure that does not take exactly one parameter") &&
        /\babsorbed\s*\.\s*residue\s*\.\s*$/.test(line.slice(0, error.column - 1).join("")) && /^collect\b/.test(at)) {
      return "collectPaths";
    }
    if (error.message.startsWith("This include (") &&
        /^include\s*\{\s*SIEVE\s*\}\s*from\s*['"]\.\/modules\/sieve\.nf['"]/.test(at)) return "moduleSuffix";
    const name = /^The name `(\w+)`/.exec(error.message)?.[1];
    if (name && at.startsWith(name) && /^\s*\.\s*out\b/.test(at.slice(name.length))) return "processOutput";
  }
  if (error.message.startsWith("Indexing a ChannelOut")) return "processOutput";
  return "unsupported";
}
