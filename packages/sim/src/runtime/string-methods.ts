/**
 * The methods of a Groovy String the simulator supports, with the messages
 * of the real errors (conformance case string-methods). Only what the
 * String page of the Nextflow reference documents is implemented; the rest
 * is refused with a message that says what to write instead.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { integer, type Value } from "./values.js";
import type * as N from "../ast/nodes.js";

const WHITESPACE = " \t\n\r\f";
const LINE_TERMINATORS = new RegExp("[\\n\\r\\u0085\\u2028\\u2029]");
/** Escapes whose meaning is the same in Java and in JavaScript regular expressions. */
const SAFE_ESCAPES = "dDwWsS.\\[](){}*+?|^$-/";

function stringArg(args: Value[], i: number, name: string): string {
  const value = args[i];
  if (value === null) throw new ScriptError(`Cannot invoke "java.lang.CharSequence.toString()" because "${name}" is null`);
  if (typeof value !== "string") throw new UnsupportedFeature(`\`${name}\` with an argument that is not a string`);
  return value;
}

function intArg(args: Value[], i: number, name: string): number {
  const value = args[i];
  if (typeof value !== "number") throw new UnsupportedFeature(`\`${name}\` with an argument that is not an integer`);
  return value;
}

/** `Integer.valueOf(s.trim())`, as Groovy's `toInteger` and `isInteger` do. */
function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  if (!/^[+-]?[0-9]+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= -2147483648 && n <= 2147483647 ? n : null;
}

/**
 * A Java regular expression as a JavaScript one, for the constructs both
 * read the same way. Anything else is refused rather than guessed.
 */
function regex(pattern: string, subject: string, name: string): RegExp {
  const refuse = (why: string): never => {
    throw new UnsupportedFeature(`\`${name}\` with the pattern '${pattern}' (${why}; the simulator reads characters, classes like [0-9], \\d \\w \\s, groups and + * ?, and \`replace\` works on a plain text)`);
  };
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (c === "\\") {
      const next = pattern[i + 1];
      if (next === undefined || !SAFE_ESCAPES.includes(next)) refuse("this escape");
      i++;
    } else if (inClass) {
      if (c === "[") refuse("a class inside a class");
      if (c === "&" && pattern[i + 1] === "&") refuse("a class intersection");
      if (c === "]") inClass = false;
    } else if (c === "[") {
      inClass = true;
    } else if (c === "(" && pattern[i + 1] === "?") {
      refuse("a group starting with (?");
    } else if ((c === "+" || c === "*" || c === "?" || c === "}") && pattern[i + 1] === "+") {
      refuse("a possessive quantifier");
    }
  }
  if (LINE_TERMINATORS.test(subject) && /[.^$]/.test(pattern.replace(/\\./g, ""))) {
    refuse("`.`, `^` and `$` do not work on a text with several lines");
  }
  try {
    return new RegExp(pattern, "g");
  } catch {
    throw new ScriptError(`Invalid regular expression: ${pattern}`);
  }
}

/** The replacement of `replaceAll`: only `$1`..`$9` group references, no escape. */
function replacer(replacement: string, groups: number, name: string): (match: RegExpMatchArray) => string {
  const parts: (string | number)[] = [];
  let text = "";
  for (let i = 0; i < replacement.length; i++) {
    const c = replacement[i]!;
    if (c === "\\") throw new UnsupportedFeature(`\`${name}\` with a backslash in the replacement (write the replacement without one)`);
    if (c !== "$") {
      text += c;
      continue;
    }
    const digit = replacement[i + 1];
    if (digit === undefined || !/[0-9]/.test(digit) || /[0-9]/.test(replacement[i + 2] ?? "")) {
      throw new UnsupportedFeature(`\`${name}\` with a $ in the replacement that is not a group reference like $1 (write the replacement without it)`);
    }
    if (Number(digit) > groups) throw new ScriptError(`No group ${digit}`);
    parts.push(text, Number(digit));
    text = "";
    i++;
  }
  parts.push(text);
  return (match) => parts.map((p) => (typeof p === "string" ? p : (match[p] ?? ""))).join("");
}

function substitute(object: string, args: Value[], name: string, all: boolean): string {
  if (args.length !== 2) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  const re = regex(stringArg(args, 0, "regex"), object, name);
  const groups = new RegExp(`${re.source}|`).exec("")!.length - 1;
  const build = replacer(stringArg(args, 1, "replacement"), groups, name);
  let done = false;
  return object.replace(re, (...m: unknown[]) => {
    const match = m.slice(0, groups + 1) as unknown as RegExpMatchArray;
    if (!all && done) return match[0]!;
    done = true;
    return build(match);
  });
}

const UNSUPPORTED_GUIDE: Record<string, string> = {
  isDouble: "it works on decimal numbers",
  isFloat: "it works on decimal numbers",
  isLong: "it works on Long integers; `isInteger` checks an Integer",
  toDouble: "it works on decimal numbers",
  toFloat: "it works on decimal numbers",
  toLong: "it makes a Long integer; `toInteger` makes an Integer",
  md5: "it computes a checksum",
  sha256: "it computes a checksum",
  execute: "it runs a command from the script; put the command in a process",
  stripIndent: "remove the indentation yourself",
};

/** Calls a String method; `undefined` when the simulator has no such method. */
export function stringMethod(object: string, name: string, args: Value[], at: N.Position): Value | undefined {
  const arity = (...counts: number[]) => {
    if (!counts.includes(args.length)) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`, at);
  };
  try {
    switch (name) {
      case "size":
      case "length":
        arity(0);
        return object.length;
      case "isEmpty":
        arity(0);
        return object.length === 0;
      case "isBlank":
        arity(0);
        return object.trim() === "";
      case "toUpperCase":
        arity(0);
        return object.toUpperCase();
      case "toLowerCase":
        arity(0);
        return object.toLowerCase();
      case "trim":
      case "strip":
        arity(0);
        return object.trim();
      case "stripLeading":
        arity(0);
        return object.trimStart();
      case "stripTrailing":
        arity(0);
        return object.trimEnd();
      case "reverse":
        arity(0);
        return [...object].reverse().join("");
      case "contains":
        arity(1);
        return object.includes(stringArg(args, 0, "s"));
      case "startsWith":
        arity(1);
        return object.startsWith(stringArg(args, 0, "prefix"));
      case "endsWith":
        arity(1);
        return object.endsWith(stringArg(args, 0, "suffix"));
      case "indexOf": {
        arity(1, 2);
        const from = args.length === 2 ? intArg(args, 1, name) : 0;
        return object.indexOf(stringArg(args, 0, "str"), Math.max(from, 0));
      }
      case "lastIndexOf": {
        arity(1, 2);
        const target = stringArg(args, 0, "str");
        if (args.length === 1) return object.lastIndexOf(target);
        const from = intArg(args, 1, name);
        return from < 0 ? -1 : object.lastIndexOf(target, from);
      }
      case "substring": {
        arity(1, 2);
        const begin = intArg(args, 0, name);
        const end = args.length === 2 ? intArg(args, 1, name) : object.length;
        if (begin < 0 || end > object.length || begin > end) {
          throw new ScriptError(`Range [${begin}, ${end}) out of bounds for length ${object.length}`);
        }
        return object.slice(begin, end);
      }
      case "replace": {
        arity(2);
        const target = stringArg(args, 0, "target");
        const replacement = stringArg(args, 1, "replacement");
        // Java inserts the replacement around every character for an empty target.
        if (target === "") return replacement + [...object].map((c) => c + replacement).join("");
        return object.split(target).join(replacement);
      }
      case "replaceAll":
        return substitute(object, args, name, true);
      case "replaceFirst":
        return substitute(object, args, name, false);
      case "tokenize": {
        arity(0, 1);
        const delimiters = args.length === 1 ? stringArg(args, 0, "delimiters") : WHITESPACE;
        const tokens: string[] = [];
        let current = "";
        for (const c of object) {
          if (delimiters.includes(c)) {
            if (current !== "") tokens.push(current);
            current = "";
          } else {
            current += c;
          }
        }
        if (current !== "") tokens.push(current);
        return tokens;
      }
      case "split": {
        arity(1);
        // String.split takes a regex: only separators without regex characters are supported.
        const sep = stringArg(args, 0, "regex");
        if (sep === "" || /[\\^$.|?*+()[\]{}]/.test(sep)) {
          throw new UnsupportedFeature(`\`split\` with the separator '${sep}' (a regular expression; \`tokenize('${sep}')\` cuts at each of its characters)`, at);
        }
        if (object === "") return [""];
        const parts = object.split(sep);
        // Java drops the trailing empty strings.
        while (parts.length > 0 && parts.at(-1) === "") parts.pop();
        return parts;
      }
      case "readLines": {
        arity(0);
        if (object === "") return [];
        const lines = object.split(/\r\n|\n|\r/);
        if (lines.at(-1) === "") lines.pop();
        return lines;
      }
      case "isInteger":
        arity(0);
        return parseInteger(object) !== null;
      case "toInteger": {
        arity(0);
        const n = parseInteger(object);
        if (n === null) throw new ScriptError(`For input string: "${object.trim()}"`);
        return integer(n);
      }
      case "toBoolean":
        arity(0);
        return ["true", "y", "1"].includes(object.trim().toLowerCase());
    }
  } catch (error) {
    if (error instanceof ScriptError && error.pos === null) throw new ScriptError(error.message, at);
    throw error;
  }
  const why = UNSUPPORTED_GUIDE[name];
  if (why !== undefined) throw new UnsupportedFeature(`The String method \`${name}\` (${why})`, at);
  return undefined;
}

/** `string * n`: the string repeated (Groovy `multiply`). */
export function repeat(text: string, times: number, at: N.Position): string {
  if (times < 0) throw new ScriptError(`multiply() should be called with a number of 0 or greater not: ${times}`, at);
  if (text.length * times > 1_000_000) throw new UnsupportedFeature("A string longer than a million characters", at);
  return text.repeat(times);
}

/** `string[i]`: one character; a negative index counts from the end. */
export function charAt(text: string, key: number, at: N.Position): string {
  if (key < -text.length) throw new ScriptError(`Negative array index [${key}] too large for array size ${text.length}`, at);
  const i = key < 0 ? text.length + key : key;
  if (i >= text.length) throw new ScriptError(`Range [${i}, ${i + 1}) out of bounds for length ${text.length}`, at);
  return text[i]!;
}
