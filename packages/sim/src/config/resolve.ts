/**
 * The configuration as Nextflow resolves it: the base, then the selected
 * profiles in order, a later value replacing an earlier one. Printed as
 * `nextflow config -flat` prints it (conformance cases `config-*`).
 */
import { ScriptError } from "../runtime/errors.js";
import { ConfigScope, parseConfig, type ConfigNode, type ConfigValue } from "./parse.js";

function merge(into: ConfigScope, from: ConfigScope): void {
  for (const [name, node] of from.children) {
    const existing = into.children.get(name);
    if (node instanceof ConfigScope) {
      if (existing instanceof ConfigScope) merge(existing, node);
      else {
        const copy = new ConfigScope();
        merge(copy, node);
        into.children.set(name, copy);
      }
    } else into.children.set(name, node);
  }
}

function quoteText(text: string): string {
  return `'${text.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n").replace(/\t/g, "\\t")}'`;
}

function formatValue(value: ConfigValue): string {
  if (typeof value === "string") return quoteText(value);
  if (Array.isArray(value)) return `[${value.map(formatValue).join(", ")}]`;
  return String(value);
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

function flatten(scope: ConfigScope, prefix: string[], lines: string[]): void {
  for (const [name, node] of scope.children) {
    const key = [...prefix, IDENTIFIER.test(name) ? name : quoteText(name)];
    if (node instanceof ConfigScope) flatten(node, key, lines);
    else lines.push(`${key.join(".")} = ${formatValue(node as ConfigValue)}`);
  }
}

export interface ResolveOptions {
  /** The profiles of `-profile a,b`, in order. */
  readonly profiles?: readonly string[];
}

/** The configuration tree after the base and the selected profiles. */
export function resolveScope(source: string, options: ResolveOptions = {}): ConfigScope {
  const parsed = parseConfig(source);
  const resolved = new ConfigScope();
  merge(resolved, parsed.base);
  // With no -profile option Nextflow activates the standard profile if declared.
  const selected = options.profiles?.length ? options.profiles : parsed.profiles.has("standard") ? ["standard"] : [];
  for (const name of selected) {
    const profile = parsed.profiles.get(name);
    if (profile === undefined) {
      throw new ScriptError(`Unknown configuration profile: '${name}'`);
    }
    merge(resolved, profile);
  }
  return resolved;
}

/** The resolved configuration, one `key = value` line per setting, in the order of the file. */
export function resolveConfig(source: string, options: ResolveOptions = {}): string[] {
  const lines: string[] = [];
  flatten(resolveScope(source, options), [], lines);
  return lines;
}

export type { ConfigNode };
