import { UnsupportedFeature } from "../runtime/errors.js";
import { ConfigScope } from "./parse.js";
import { resolveScope } from "./resolve.js";

export type SimulatedExecutor = "local" | "slurm";

/** Read a single global executor. Per-process dispatch and scheduler options
 * would require a different resource model and must not silently take effect. */
export function configuredExecutor(scope: ConfigScope): SimulatedExecutor {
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
  const name = byProcess !== undefined ? byProcess : byName;
  if (name === undefined) return "local";
  if (name !== "local" && name !== "slurm") {
    throw new UnsupportedFeature("An executor other than the literal 'local' or 'slurm'");
  }
  if (name === "slurm") {
    for (const key of executor?.children.keys() ?? []) {
      if (key !== "name") throw new UnsupportedFeature(`\`executor.${key}\` on a simulated queue`);
    }
  }
  return name;
}

/** Resolve configuration only. No queue is created and no task is submitted. */
export function resolveExecutor(source: string, profiles: readonly string[] = []): SimulatedExecutor {
  return configuredExecutor(resolveScope(source, { profiles }));
}
