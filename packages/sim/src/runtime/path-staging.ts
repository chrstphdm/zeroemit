import type { Expr, Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfPath, format, isMap, type Value } from "./values.js";

/** Only simple names in the task directory. No folders, interpolation or mixed wildcards. */
export function stagePattern(expr: Expr): string {
  if (expr.kind === "constant" && typeof expr.value === "string" &&
      /^(?:\*|[A-Za-z0-9][A-Za-z0-9_.-]*(?:(?:\*|\?+)[A-Za-z0-9_.-]*)?)$/.test(expr.value)) {
    return expr.value;
  }
  throw new UnsupportedFeature("A stageAs pattern other than a simple literal file name with at most one * or one group of ?", expr.pos);
}

function localName(pattern: string | null, file: NfPath, count: number, ordinal: number): string {
  if (pattern === null || pattern === "*") return file.name;
  if (pattern.includes("?")) return pattern.replace(/\?+/, marks => String(ordinal).padStart(marks.length, "0"));
  const suffix = count === 1 ? "" : String(ordinal);
  return pattern.includes("*") ? pattern.replace("*", suffix) : pattern + suffix;
}

/** Preserve arrival order and duplicates in the command. A repeated source may
 * share a staged name, but two distinct sources must never overwrite one another. */
export function stagePaths(value: Value, pattern: string | null, process: string, at: Position) {
  const values = Array.isArray(value) ? value : [value];
  if (!values.length) throw new UnsupportedFeature("An empty list supplied to a path input", at);
  const sources = new Map<string, Set<string>>();
  const entries = values.map((file, i) => {
    if (isMap(file)) throw new ScriptError(`Not a valid path value type: java.util.LinkedHashMap (${format(file)})\nKeep only the file paths before collecting the list.`, at);
    if (!(file instanceof NfPath)) throw new UnsupportedFeature("A path input other than a file or a flat list of files", at);
    const name = localName(pattern, file, values.length, i + 1);
    const paths = sources.get(name) ?? new Set<string>();
    paths.add(file.path);
    sources.set(name, paths);
    return { file, name };
  });
  const conflicts = [...sources].filter(([, paths]) => paths.size > 1)
    .map(([name, paths]) => `${name} (${[...paths].join(", ")})`);
  if (conflicts.length) {
    throw new ScriptError(`Process \`${process}\` input file name collision -- There are multiple input files for each of the following file names: ${conflicts.join(", ")}\nUse stageAs with a numbered pattern to keep the files distinct.`, at);
  }
  return entries;
}
