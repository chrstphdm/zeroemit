import { UnsupportedFeature } from "../runtime/errors.js";
import { ConfigScope } from "./parse.js";
import { resolveScope } from "./resolve.js";

export type SimulatedExecutor = "local" | "slurm";

/** Read a single global executor and its shared admission limit. */
export function configuredExecutor(scope: ConfigScope): { name: SimulatedExecutor; queueSize?: number } {
  const process = scope.children.get("process");
  const executor = scope.children.get("executor");
  if (executor !== undefined && !(executor instanceof ConfigScope)) {
    throw new UnsupportedFeature("A scalar `executor` setting (use `process.executor`)");
  }
  if (process !== undefined && !(process instanceof ConfigScope)) {
    throw new UnsupportedFeature("A scalar `process` setting");
  }
  for (const [name, node] of process?.children ?? []) {
    if (/^with(Name|Label):/.test(name) && node instanceof ConfigScope && node.children.has("executor")) {
      throw new UnsupportedFeature("Selecting an executor per process");
    }
  }
  const byProcess = process?.children.get("executor");
  const byName = executor?.children.get("name");
  if (byProcess !== undefined && byName !== undefined && byProcess !== byName) {
    throw new UnsupportedFeature("Conflicting `executor.name` and `process.executor` settings");
  }
  const selected = byProcess !== undefined ? byProcess : byName;
  const name = selected === undefined ? "local" : selected;
  if (name !== "local" && name !== "slurm") {
    throw new UnsupportedFeature("An executor other than the literal 'local' or 'slurm'");
  }
  if (name === "slurm") {
    for (const key of executor?.children.keys() ?? []) {
      if (key !== "name" && key !== "queueSize") throw new UnsupportedFeature(`\`executor.${key}\` on a simulated queue`);
    }
  }
  const queueSize = executor?.children.get("queueSize");
  if (queueSize === undefined) return { name };
  if (name !== "slurm") throw new UnsupportedFeature("`executor.queueSize` outside a simulated SLURM queue");
  if (typeof queueSize !== "number" || !Number.isSafeInteger(queueSize) || queueSize < 0 || queueSize > 2147483647) {
    throw new UnsupportedFeature("An `executor.queueSize` outside the integer range 0 to 2147483647");
  }
  return { name, queueSize };
}

/** Resolve configuration only. No queue is created and no task is submitted. */
export function resolveExecutor(source: string, profiles: readonly string[] = []): SimulatedExecutor {
  return configuredExecutor(resolveScope(source, { profiles })).name;
}
