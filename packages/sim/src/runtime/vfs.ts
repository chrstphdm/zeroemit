/**
 * Virtual file system: the files of a level, keyed by absolute path. The
 * script runs in `launchDir`; relative paths are resolved against it, as
 * Nextflow resolves them against the launch directory.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfPath } from "./values.js";

export class VirtualFs {
  private readonly files = new Map<string, string>();

  /** @param files Contents keyed by path relative to the launch directory. */
  constructor(
    readonly launchDir: string,
    files: Record<string, string>,
  ) {
    for (const [path, content] of Object.entries(files)) this.files.set(this.resolve(path), content);
  }

  /** Absolute, normalised path (`.` and `..` removed). */
  resolve(path: string): string {
    const parts: string[] = [];
    for (const part of (path.startsWith("/") ? path : `${this.launchDir}/${path}`).split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    return `/${parts.join("/")}`;
  }

  read(path: NfPath): string {
    const content = this.files.get(path.path);
    if (content === undefined) throw new ScriptError(`No such file or directory: ${path.path}`);
    return content;
  }

  /**
   * `channel.fromPath` with its default options: files only, hidden files
   * excluded. A pattern without glob characters is returned as is, even when
   * the file does not exist (conformance case from-path-view).
   */
  match(pattern: string): NfPath[] {
    if (/[[\]]|\*\*|\{[^}]*\{/.test(pattern)) throw new UnsupportedFeature(`The glob pattern '${pattern}'`);
    const absolute = this.resolve(pattern);
    if (!/[*?{]/.test(pattern)) return [new NfPath(absolute)];
    const regex = new RegExp(`^${globToRegex(absolute, false)}$`);
    return [...this.files.keys()]
      .filter((path) => regex.test(path) && !path.slice(path.lastIndexOf("/") + 1).startsWith("."))
      .sort()
      .map((path) => new NfPath(path));
  }
}

/**
 * A glob of one path as a regular expression: `*` and `?` stay within a
 * path segment, `{a,b}` is one of the alternatives (not nested). With
 * `capture`, `*` and `?` are groups, as in Nextflow's readPrefix.
 */
export function globToRegex(glob: string, capture: boolean): string {
  let out = "";
  let inBraces = false;
  for (const c of glob) {
    if (c === "*") out += capture ? "([^/]*)" : "[^/]*";
    else if (c === "?") out += capture ? "([^/])" : "[^/]";
    else if (c === "{") {
      out += "(?:";
      inBraces = true;
    } else if (c === "}") {
      out += ")";
      inBraces = false;
    } else if (c === "," && inBraces) out += "|";
    else out += c.replace(/[.+^$()|\\]/g, "\\$&");
  }
  return out;
}
