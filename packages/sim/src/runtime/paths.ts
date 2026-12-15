/**
 * What a Path answers beyond `name` and `text` (family 6, #137): filesystem
 * attributes and navigation over the virtual file system, and reading. Checked
 * with real files in conformance/cases/paths. Printing a path gives an absolute
 * path that differs between machines, so the case prints names only.
 */
import type { Position } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { stringMethod } from "./string-methods.js";
import { Closure, NfPath, integer, type Value } from "./values.js";
import type { VirtualFs } from "./vfs.js";

type Call = (closure: Closure, args: Value[]) => Value;

const parentOf = (path: string, at: Position): NfPath | null => {
  if (path === "/") return null;
  const cut = path.lastIndexOf("/");
  if (cut < 0) throw new UnsupportedFeature("The parent of a relative path", at);
  return new NfPath(cut === 0 ? "/" : path.slice(0, cut));
};

/** `Path.resolve`: an absolute argument replaces the path, `.` and `..` segments are refused (Java keeps them, the simulator would fold them). */
export function resolvePath(base: string, other: Value, at: Position): NfPath {
  if (typeof other !== "string") throw new UnsupportedFeature("`resolve` with an argument that is not a string", at);
  if (other.split("/").some((part) => part === "." || part === "..")) throw new UnsupportedFeature("`resolve` with a `.` or `..` segment", at);
  if (other.startsWith("/")) return new NfPath(other.replace(/\/+$/, "") || "/");
  const joined = other === "" ? base : `${base === "/" ? "" : base}/${other}`;
  return new NfPath(joined.replace(/\/+/g, "/").replace(/(.)\/$/, "$1"));
}

function relativize(from: string, to: string): NfPath {
  const prefix = from === "/" ? "/" : `${from}/`;
  if (to === from) return new NfPath("");
  if (!to.startsWith(prefix)) throw new UnsupportedFeature("`relativize` of a path that is not under this one");
  return new NfPath(to.slice(prefix.length));
}

/** The properties of a path that are not a name. Undefined when the name is none of them. */
export function pathProperty(path: NfPath, name: string, fs: VirtualFs, at: Position): Value | undefined {
  switch (name) {
    case "scheme":
      return "file";
    case "parent": {
      const parent = parentOf(path.path, at);
      // The launch directory is a stand-in: what lies above it, and its name, are those of the real folder.
      if (parent !== null && parent.path !== fs.launchDir && !parent.path.startsWith(`${fs.launchDir}/`)) {
        throw new UnsupportedFeature("The `parent` of the launch directory: it is the folder the script runs in", at);
      }
      return parent;
    }
  }
  return undefined;
}

export function pathMethod(path: NfPath, name: string, args: Value[], fs: VirtualFs, call: Call, at: Position): Value | undefined {
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`, at);
  };
  const other = (): NfPath => {
    const value = args[0];
    if (!(value instanceof NfPath)) throw new UnsupportedFeature(`\`${name}\` with an argument that is not a path`, at);
    return value;
  };
  switch (name) {
    case "exists":
      arity(0);
      return fs.exists(path.path);
    case "isFile":
      arity(0);
      return fs.isFile(path.path);
    case "isDirectory":
      arity(0);
      return fs.isDirectory(path.path);
    case "isEmpty":
      arity(0);
      return fs.isDirectory(path.path) ? false : (fs.size(path.path) ?? 0) === 0;
    case "isHidden":
      arity(0);
      return path.name.startsWith(".");
    case "isLink":
      arity(0);
      return false;
    case "isAbsolute":
      arity(0);
      return true;
    case "size": {
      arity(0);
      const bytes = fs.size(path.path);
      if (bytes === undefined) throw new UnsupportedFeature("`size` of a file that does not exist or of a directory: Nextflow fails with the machine's own path in the message", at);
      return integer(bytes);
    }
    case "getText":
      arity(0);
      return located(() => fs.read(path), at);
    case "readLines":
      arity(0);
      return stringMethod(located(() => fs.read(path), at), "readLines", [], at);
    case "eachLine": {
      arity(1);
      const closure = args[0];
      if (!(closure instanceof Closure) || closure.paramCount !== 1) throw new UnsupportedFeature("`eachLine` without a closure of one parameter", at);
      const lines = stringMethod(located(() => fs.read(path), at), "readLines", [], at) as Value[];
      if (lines.length === 0) throw new UnsupportedFeature("`eachLine` on an empty file: its result was not checked", at);
      let last: Value = null;
      for (const line of lines) last = call(closure, [line]);
      return last;
    }
    case "resolve":
      arity(1);
      return resolvePath(path.path, args[0]!, at);
    case "resolveSibling": {
      arity(1);
      const parent = parentOf(path.path, at);
      if (parent === null) throw new UnsupportedFeature("`resolveSibling` of the root", at);
      return resolvePath(parent.path, args[0]!, at);
    }
    case "relativize":
      arity(1);
      return relativize(path.path, other().path);
  }
  return undefined;
}

function located(read: () => string, at: Position): string {
  try {
    return read();
  } catch (error) {
    if (error instanceof ScriptError && error.pos === null) throw new ScriptError(error.message, at);
    throw error;
  }
}
