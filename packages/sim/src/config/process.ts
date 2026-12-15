/**
 * The settings of one process once the configuration is applied. Probed
 * with Nextflow 26.10.7 (conformance cases `config-process/*`), from the
 * weakest source to the strongest:
 *
 *   1. the generic `process { cpus = 1 }` of the configuration;
 *   2. the directives written in the process itself;
 *   3. the `withLabel:` blocks that match one of the labels of the process;
 *   4. the `withName:` blocks that match the name of the process.
 *
 * Inside 3 and inside 4, every matching block applies in the order of the
 * file, a later value replacing an earlier one, whatever the order of the
 * labels in the process. A pattern is a regular expression that must match
 * the whole name or label; a leading `!` negates it.
 */
import { UnsupportedFeature } from "../runtime/errors.js";
import { ConfigScope, type ConfigValue } from "./parse.js";

export interface ProcessIdentity {
  readonly name: string;
  readonly labels: readonly string[];
  /** The literal directives of the process body, by name. */
  readonly directives?: Readonly<Record<string, ConfigValue>>;
}

/** A pattern the simulator reads the same way as Java: letters, digits and the usual regular expression marks. */
const SAFE_PATTERN = /^[A-Za-z0-9_.*+?|()[\]^:-]*$/;

function matches(selector: string, subject: string, at: string): boolean {
  const negated = selector.startsWith("!");
  const pattern = negated ? selector.slice(1) : selector;
  if (!SAFE_PATTERN.test(pattern) || pattern.includes(":")) {
    throw new UnsupportedFeature(`The selector '${at}${selector}' (only simple names and regular expressions without \`:\` or escapes are read)`);
  }
  const found = new RegExp(`^(?:${pattern})$`).test(subject);
  return negated ? !found : found;
}

/** Writes a block's settings, nested scopes (`ext`) as dotted keys. */
function collect(scope: ConfigScope, prefix: string, into: Map<string, ConfigValue>): void {
  for (const [name, node] of scope.children) {
    if (name.startsWith("withName:") || name.startsWith("withLabel:")) continue;
    const key = prefix === "" ? name : `${prefix}.${name}`;
    if (node instanceof ConfigScope) collect(node, key, into);
    else into.set(key, node);
  }
}

/** The settings of a process from the resolved configuration tree (`resolveScope`). */
export function processSettings(config: ConfigScope, process: ProcessIdentity): Map<string, ConfigValue> {
  const settings = new Map<string, ConfigValue>();
  const scope = config.children.get("process");
  if (scope instanceof ConfigScope) collect(scope, "", settings);
  for (const [name, value] of Object.entries(process.directives ?? {})) settings.set(name, value);
  if (!(scope instanceof ConfigScope)) return settings;
  for (const kind of ["withLabel", "withName"] as const) {
    for (const [key, node] of scope.children) {
      if (!key.startsWith(`${kind}:`) || !(node instanceof ConfigScope)) continue;
      const selector = key.slice(kind.length + 1);
      const hit = kind === "withLabel" ? process.labels.some((label) => matches(selector, label, `${kind}: `)) : matches(selector, process.name, `${kind}: `);
      if (hit) collect(node, "", settings);
    }
  }
  return settings;
}
