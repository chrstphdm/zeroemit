/**
 * Virtual file system: the files of a level, keyed by absolute path. The
 * script runs in `launchDir`; relative paths are resolved against it, as
 * Nextflow resolves them against the launch directory.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfPath } from "./values.js";
import { globToRegex } from "../glob.js";

export { globToRegex };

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
    if (content === undefined) {
      if (this.isDirectory(path.path)) throw new ScriptError("Is a directory");
      throw new ScriptError(`No such file or directory: ${path.path}`);
    }
    return content;
  }

  isFile(path: string): boolean {
    return this.files.has(path);
  }

  /** A directory exists as soon as a file lies under it (the virtual file system holds files only). */
  isDirectory(path: string): boolean {
    const prefix = path === "/" ? "/" : `${path}/`;
    for (const key of this.files.keys()) if (key.startsWith(prefix)) return true;
    return false;
  }

  exists(path: string): boolean {
    return this.isFile(path) || this.isDirectory(path);
  }

  /** The length of a file in bytes (UTF-8). */
  size(path: string): number | undefined {
    const content = this.files.get(path);
    if (content === undefined) return undefined;
    let bytes = 0;
    for (const char of content) {
      const code = char.codePointAt(0)!;
      bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    }
    return bytes;
  }

  /** A task output must never overwrite an input or a previous output. */
  writeNew(path: string, content: string): void {
    this.writeBatchNew([{path,content}]);
  }

  /** A multi-output task commits all declared files or none. */
  writeBatchNew(entries: readonly {path:string;content:string}[]): void {
    const seen=new Set<string>();
    for(const {path} of entries){
      if(this.files.has(path)||seen.has(path))throw new ScriptError(`Task output already exists: ${path}`);
      seen.add(path);
    }
    for(const {path,content} of entries)this.files.set(path,content);
  }

  /**
   * `channel.fromPath` with its default options: files only, hidden files
   * excluded. A pattern without glob characters is returned as is, even when
   * the file does not exist (conformance case from-path-view).
   */
  match(pattern: string): NfPath[] {
    return this.matchWith(pattern, {});
  }

  /** The directories that hold at least one file (a directory of the virtual file system is implicit). */
  private directories(): Set<string> {
    const dirs = new Set<string>();
    for (const path of this.files.keys()) {
      for (let i = path.indexOf("/", 1); i !== -1; i = path.indexOf("/", i + 1)) dirs.add(path.slice(0, i));
    }
    return dirs;
  }

  /**
   * `channel.fromPath` with its options (conformance case from-path-options).
   * `hidden` only looks at the name of the file, `maxDepth` counts the
   * directories below the one before the first glob character, and
   * `**` crosses directories (`**` + `/` needs at least one directory).
   */
  matchWith(pattern: string, options: FromPathOptions): NfPath[] {
    const type = options.type ?? "file";
    // A pattern whose last segment starts with a dot (`.*`) matches hidden files without the option.
    const hidden = (options.hidden ?? false) || pattern.slice(pattern.lastIndexOf("/") + 1).startsWith(".");
    const globstar = pattern.includes("**");
    if (/[[\]]|\{[^}]*\{/.test(pattern)) throw new UnsupportedFeature(`The glob pattern '${pattern}'`);
    if (globstar && type !== "file") throw new UnsupportedFeature(`The glob pattern '${pattern}' with \`type: '${type}'\``);
    const absolute = this.resolve(pattern);
    if (!/[*?{]/.test(pattern)) {
      if (options.checkIfExists === true && !this.files.has(absolute) && !this.directories().has(absolute)) {
        throw new ScriptError(`No such file or directory: ${absolute}`);
      }
      return [new NfPath(absolute)];
    }
    const lastSlash = pattern.lastIndexOf("/");
    if (options.maxDepth !== undefined && !globstar && /[*?{]/.test(pattern.slice(0, lastSlash + 1))) {
      throw new UnsupportedFeature(`\`maxDepth\` with the glob pattern '${pattern}'`);
    }
    const body = globToRegex(absolute.replace(/\*\*\//g, "\u0000").replace(/\*\*/g, "\u0001"), false)
      .replace(/\u0000/g, "(?:[^/]+/)+")
      .replace(/\u0001/g, ".*");
    const regex = new RegExp(`^${body}$`);
    const baseLength = this.resolve(pattern.slice(0, Math.max(pattern.search(/[*?{]/), 0)).replace(/[^/]*$/, "") || ".").length;
    const dirs = this.directories();
    const candidates = type === "file" ? [...this.files.keys()] : type === "dir" ? [...dirs] : [...this.files.keys(), ...dirs];
    const found = candidates
      .filter((path) => regex.test(path))
      .filter((path) => hidden || !path.slice(path.lastIndexOf("/") + 1).startsWith("."))
      .filter((path) => options.maxDepth === undefined || path.slice(baseLength).split("/").filter(Boolean).length - 1 <= options.maxDepth)
      .sort();
    if (found.length === 0 && options.checkIfExists === true) {
      if (globstar || lastSlash === -1) throw new UnsupportedFeature(`\`checkIfExists\` with no match for the glob pattern '${pattern}'`);
      throw new ScriptError(`No files match pattern \`${pattern.slice(lastSlash + 1)}\` at path: ${pattern.slice(0, lastSlash + 1)}`);
    }
    return found.map((path) => new NfPath(path));
  }
}

/** The options of `channel.fromPath` that the simulator reads. */
export interface FromPathOptions {
  readonly type?: "file" | "dir" | "any";
  readonly hidden?: boolean;
  readonly maxDepth?: number;
  readonly checkIfExists?: boolean;
}
