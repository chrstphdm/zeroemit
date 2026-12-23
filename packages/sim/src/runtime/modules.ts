import type { ScriptNode } from "../ast/nodes.js";
import { lintScript } from "../lint.js";
import { UnsupportedFeature } from "./errors.js";

/** Only a flat module with one self-contained process can be linked.
 * No disk lookup, path normalisation, aliasing or recursive imports. */
export function linkModules(script: ScriptNode, files: Readonly<Record<string, string>>): ScriptNode {
  if (!script.includes.length) return script;
  const processes = [...script.processes];
  for (const { source, entries, pos } of script.includes) {
    const entry = entries[0];
    if (!/^\.\/modules\/[A-Za-z0-9_-]+$/.test(source) || entries.length !== 1 || !entry || entry.alias !== null) {
      throw new UnsupportedFeature("This include (use one process from a bundled ./modules/name)", pos);
    }
    const path = source.slice(2) + ".nf";
    const text = Object.hasOwn(files, path) ? files[path] : undefined;
    if (text === undefined) throw new UnsupportedFeature("A module not supplied by this level (" + path + ")", pos);
    const { script: unit, diagnostics } = lintScript(text);
    const process = unit?.processes[0];
    if (!unit || diagnostics.some(d => d.severity === "error") || !process || unit.processes.length !== 1 ||
        unit.entry || unit.includes.length || unit.workflows.length || unit.functions.length || unit.params ||
        unit.paramsV1.length || unit.outputs || unit.opaque.length || process.name !== entry.name) {
      throw new UnsupportedFeature("A module other than a single process named " + entry.name + " (" + path + ")", pos);
    }
    processes.push(process);
  }
  return { ...script, includes: [], processes };
}
