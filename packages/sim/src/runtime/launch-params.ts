/**
 * The parameters that reach a script from outside: `params` of `nextflow.config`
 * (with the selected profiles) and the `--name value` of the launch line
 * (level field `launch.params`, ADR 0028). Probed with Nextflow 26.10.7
 * (conformance cases `launch-params-*`):
 *
 * - the launch line beats the configuration, which beats the script default;
 * - with the typed `params { }` block, a value must match the declared type
 *   (`Parameter \`x\` with type Integer cannot be assigned to text [String]`);
 *   the launch line converts text (`--x 007` gives 7, `--name 7` gives '7'),
 *   the configuration does not; a launch parameter that the script does not
 *   declare is an error, an undeclared configuration parameter is ignored;
 * - with legacy `params.x = v`, every value of the launch line is a String
 *   (even `--flag` alone: 'true'), the configuration keeps its types and adds
 *   the parameters the script does not mention.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Decimal, type Value } from "./values.js";
import { ConfigScope, type ConfigValue } from "../config/parse.js";

export type LaunchValue = string | number | boolean;

export interface LaunchParams {
  readonly config: ReadonlyMap<string, ConfigValue>;
  readonly launch: Readonly<Record<string, LaunchValue>>;
}

/** The `params` settings of a resolved configuration; a nested group is refused. */
export function configParams(scope: ConfigScope): Map<string, ConfigValue> {
  const out = new Map<string, ConfigValue>();
  const params = scope.children.get("params");
  if (params === undefined) return out;
  if (!(params instanceof ConfigScope)) throw new UnsupportedFeature("`params` set to something other than a group of parameters in the configuration");
  for (const [name, node] of params.children) {
    if (node instanceof ConfigScope) throw new UnsupportedFeature(`The nested parameter \`params.${name}.…\` in the configuration`);
    if (node === null) throw new UnsupportedFeature(`\`params.${name} = null\` in the configuration`);
    out.set(name, node);
  }
  return out;
}

function fromConfig(value: ConfigValue): Value {
  if (Array.isArray(value)) return value.map(fromConfig);
  if (typeof value === "number" && !Number.isInteger(value)) {
    const [whole = "0", fraction = ""] = String(value).split(".");
    if (/e/i.test(String(value))) throw new UnsupportedFeature("A decimal parameter this small or large in the configuration");
    return new Decimal(BigInt(whole + fraction), fraction.length);
  }
  return value;
}

/** The type Nextflow names in its message (`[String]`, `[Integer]`, `[Float]`, `[Boolean]`). */
function kind(value: ConfigValue): string {
  if (typeof value === "string") return "String";
  if (typeof value === "boolean") return "Boolean";
  if (typeof value === "number") return Number.isInteger(value) ? "Integer" : "Float";
  return "List";
}

function mismatch(name: string, type: string, value: ConfigValue): ScriptError {
  return new ScriptError(`Parameter \`${name}\` with type ${type} cannot be assigned to ${String(value)} [${kind(value)}]`);
}

/** The value of a declared (typed) parameter that comes from outside, or undefined when nothing overrides its default. */
export function typedOverride(name: string, type: "Integer" | "String" | "Boolean", input: LaunchParams): Value | undefined {
  const launched = input.launch[name];
  if (launched !== undefined) {
    if (type === "String") return String(launched);
    if (type === "Integer") {
      if (typeof launched === "number" && Number.isInteger(launched)) return launched;
      if (typeof launched === "string" && /^-?\d+$/.test(launched)) return Number(launched);
    } else if (typeof launched === "boolean") return launched;
    else if (launched === "true" || launched === "false") return launched === "true";
    throw mismatch(name, type, launched);
  }
  const configured = input.config.get(name);
  if (configured === undefined) return undefined;
  const ok = type === "String" ? typeof configured === "string" : type === "Boolean" ? typeof configured === "boolean" : typeof configured === "number" && Number.isInteger(configured);
  if (!ok) throw mismatch(name, type, configured);
  return fromConfig(configured);
}

/** The parameters that override (or add to) the legacy `params.x = v` of the script. */
export function legacyOverrides(input: LaunchParams): Map<string, Value> {
  const out = new Map<string, Value>();
  for (const [name, value] of input.config) out.set(name, fromConfig(value));
  for (const [name, value] of Object.entries(input.launch)) out.set(name, String(value));
  return out;
}

/** A launch parameter that no `params { }` declaration names is an error, as on the command line. */
export function checkDeclared(declared: ReadonlySet<string>, input: LaunchParams): void {
  for (const name of Object.keys(input.launch)) {
    if (!declared.has(name)) throw new ScriptError(`Parameter \`${name}\` was specified on the command line or params file but is not declared in the script or config`);
  }
}
