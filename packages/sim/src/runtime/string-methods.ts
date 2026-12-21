/**
 * The methods of a Groovy String the simulator supports, with the messages
 * of the real errors (conformance case string-methods). Only what the
 * String page of the Nextflow reference documents is implemented; the rest
 * is refused with a message that says what to write instead.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { printfText } from "./printf.js";
import { integer, type Value } from "./values.js";
import type * as N from "../ast/nodes.js";

const WHITESPACE = " \t\n\r\f";
const LINE_TERMINATORS = new RegExp("[\\n\\r\\u0085\\u2028\\u2029]");
/** Escapes whose meaning is the same in Java and in JavaScript regular expressions. */
const SAFE_ESCAPES = "dDwWsS.\\[](){}*+?|^$-/";

function stringArg(args: Value[], i: number, name: string): string {
  const value = args[i];
  if (value === null) {
    // The real message depends on the method; only these two were checked.
    if (name === "s" || name === "delimiters") throw new ScriptError(`Cannot invoke "java.lang.CharSequence.toString()" because "${name}" is null`);
    throw new UnsupportedFeature(`A null argument for \`${name}\` (the real error message depends on the method)`);
  }
  if (typeof value !== "string") throw new UnsupportedFeature(`\`${name}\` with an argument that is not a string`);
  return value;
}

function intArg(args: Value[], i: number, name: string): number {
  const value = args[i];
  if (typeof value !== "number") throw new UnsupportedFeature(`\`${name}\` with an argument that is not an integer`);
  return value;
}

/** Java's `trim`: removes every character up to U+0020, control characters included, and nothing above it. */
function javaTrim(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text.charCodeAt(start) <= 0x20) start++;
  while (end > start && text.charCodeAt(end - 1) <= 0x20) end--;
  return text.slice(start, end);
}

/** `Character.isWhitespace`: the space characters except the no-break ones, and the separators U+001C to U+001F. */
function isJavaWhitespace(code: number): boolean {
  return (
    (code >= 0x09 && code <= 0x0d) || (code >= 0x1c && code <= 0x20) || code === 0x1680 || (code >= 0x2000 && code <= 0x2006) ||
    (code >= 0x2008 && code <= 0x200a) || code === 0x2028 || code === 0x2029 || code === 0x205f || code === 0x3000
  );
}

/** Java's `strip`, `stripLeading` and `stripTrailing`. */
function javaStrip(text: string, leading: boolean, trailing: boolean): string {
  let start = 0;
  let end = text.length;
  if (leading) while (start < end && isJavaWhitespace(text.charCodeAt(start))) start++;
  if (trailing) while (end > start && isJavaWhitespace(text.charCodeAt(end - 1))) end--;
  return text.slice(start, end);
}

/** `Integer.valueOf(s.trim())`, as Groovy's `toInteger` and `isInteger` do. */
function parseInteger(text: string): number | null {
  const trimmed = javaTrim(text);
  if (!/^[+-]?[0-9]+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= -2147483648 && n <= 2147483647 ? n : null;
}

/** Java's `\s`: [ \t\n\x0B\f\r], where JavaScript's also takes the no-break space and the Unicode spaces. */
const JAVA_SPACE = " \\t\\n\\x0B\\f\\r";

/**
 * A Java regular expression as a JavaScript one, for the constructs both
 * read the same way. Anything else is refused rather than guessed.
 */
export function regex(pattern: string, subject: string, name: string): RegExp {
  const refuse = (why: string): never => {
    throw new UnsupportedFeature(`\`${name}\` with the pattern '${pattern}' (${why}; the simulator reads characters, classes like [0-9], \\d \\w \\s, groups and + * ?, and \`replace\` works on a plain text)`);
  };
  // Java works on code points, JavaScript on UTF-16 units: `.` and a negated class differ on an emoji.
  if (/[\ud800-\udfff]/.test(subject)) refuse("a text with characters outside the Basic Multilingual Plane");
  let js = "";
  let inClass = false;
  let atom = false; // a `{n}` may follow
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (c === "\\") {
      const next = pattern[i + 1];
      if (next === undefined || !SAFE_ESCAPES.includes(next)) refuse("this escape");
      i++;
      if (next === "s") js += inClass ? JAVA_SPACE : `[${JAVA_SPACE}]`;
      else if (next === "S") {
        if (inClass) refuse("`\\S` inside a class");
        js += `[^${JAVA_SPACE}]`;
      } else js += c + next;
      atom = true;
    } else if (inClass) {
      if (c === "[") refuse("a class inside a class");
      if (c === "&" && pattern[i + 1] === "&") refuse("a class intersection");
      if (c === "]") inClass = false;
      js += c;
      atom = c === "]";
    } else if (c === "[") {
      inClass = true;
      js += c;
      let j = i + 1;
      if (pattern[j] === "^") {
        js += "^";
        j++;
      }
      // Java reads `[]]` as a class holding `]`, JavaScript as an empty class and a `]`.
      if (pattern[j] === "]") refuse("a `]` right after `[`");
      i = j - 1;
    } else if (c === "(" && pattern[i + 1] === "?") {
      refuse("a group starting with (?");
    } else if ((c === "+" || c === "*" || c === "?" || c === "}") && pattern[i + 1] === "+") {
      refuse("a possessive quantifier");
    } else if (c === "{") {
      // Only `{n}`, `{n,}` and `{n,m}` after an atom: Java refuses any other `{`.
      const quantifier = /^\{[0-9]+(,[0-9]*)?\}/.exec(pattern.slice(i));
      if (!atom || quantifier === null) refuse("a `{` that is not a `{n}`, `{n,}` or `{n,m}` quantifier");
      js += quantifier![0];
      i += quantifier![0].length - 1;
      atom = false;
    } else {
      js += c;
      atom = !"(|".includes(c);
    }
  }
  if (LINE_TERMINATORS.test(subject) && /[.^$]/.test(pattern.replace(/\\./g, ""))) {
    refuse("`.`, `^` and `$` do not work on a text with several lines");
  }
  try {
    return new RegExp(js, "g");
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

export function readLines(object: string): string[] {
  if (object === "") return [];
  const lines = object.split(/\r\n|\n|\r/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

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
        return javaStrip(object, true, true) === "";
      case "toUpperCase":
        arity(0);
        return object.toUpperCase();
      case "toLowerCase":
        arity(0);
        return object.toLowerCase();
      case "trim":
        arity(0);
        return javaTrim(object);
      case "strip":
        arity(0);
        return javaStrip(object, true, true);
      case "stripLeading":
        arity(0);
        return javaStrip(object, true, false);
      case "stripTrailing":
        arity(0);
        return javaStrip(object, false, true);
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
      case "take":
      case "drop":
      case "takeRight":
      case "dropRight": {
        // Probed with Nextflow 26.10.7 (conformance case string-methods). A negative count is refused: not probed.
        arity(1);
        const n = intArg(args, 0, name);
        if (n < 0) throw new UnsupportedFeature(`\`${name}\` with a negative number`, at);
        if (name === "take") return object.slice(0, n);
        if (name === "drop") return object.slice(n);
        if (name === "takeRight") return n === 0 ? "" : object.slice(-n);
        return object.slice(0, Math.max(0, object.length - n));
      }
      case "capitalize":
        arity(0);
        return object.slice(0, 1).toUpperCase() + object.slice(1);
      case "uncapitalize":
        arity(0);
        return object.slice(0, 1).toLowerCase() + object.slice(1);
      case "padLeft":
      case "padRight":
      case "center": {
        arity(1, 2);
        const width = intArg(args, 0, name);
        const pad = args.length === 2 ? stringArg(args, 1, "padding") : " ";
        if (pad.length !== 1) throw new UnsupportedFeature(`\`${name}\` with a padding of more than one character`, at);
        const missing = Math.max(0, width - object.length);
        if (name === "padLeft") return pad.repeat(missing) + object;
        if (name === "padRight") return object + pad.repeat(missing);
        const left = Math.floor(missing / 2);
        return pad.repeat(left) + object + pad.repeat(missing - left);
      }
      case "toList": {
        arity(0);
        if (/[\ud800-\udfff]/.test(object)) throw new UnsupportedFeature("`toList` on a text with characters outside the Basic Multilingual Plane", at);
        return [...object];
      }
      case "charAt": {
        arity(1);
        const i = intArg(args, 0, name);
        if (i < 0 || i >= object.length) throw new UnsupportedFeature("`charAt` out of the text (the error message was not probed)", at);
        return object[i]!;
      }
      case "getAt":
        arity(1);
        return charAt(object, intArg(args, 0, name), at);
      case "count": {
        arity(1);
        const part = stringArg(args, 0, "text");
        if (part === "") throw new UnsupportedFeature("`count` of an empty text", at);
        return object.split(part).length - 1;
      }
      case "compareTo": {
        // Java: the difference of the first characters that differ, else of the lengths.
        arity(1);
        const other = stringArg(args, 0, "other");
        const n = Math.min(object.length, other.length);
        for (let i = 0; i < n; i++) if (object[i] !== other[i]) return object.charCodeAt(i) - other.charCodeAt(i);
        return object.length - other.length;
      }
      case "equalsIgnoreCase": {
        arity(1);
        const other = args[0];
        if (typeof other !== "string") return false;
        if (/[^\x00-\x7f]/.test(object + other)) throw new UnsupportedFeature("`equalsIgnoreCase` on characters other than ASCII", at);
        return object.toLowerCase() === other.toLowerCase();
      }
      case "isNumber": {
        // Whole and plain decimal numbers are answered; the exotic forms ('1e3', '+5', '.5', '0x1F') were not probed.
        arity(0);
        if (/^-?[0-9]+(\.[0-9]+)?$/.test(object)) return true;
        if (!/[0-9]/.test(object)) return false;
        throw new UnsupportedFeature("`isNumber` on a text that is neither plain digits nor plain letters", at);
      }
      case "toString":
        arity(0);
        return object;
      case "formatted": {
        if (args.length === 0) throw new UnsupportedFeature("`formatted` without arguments", at);
        if (args.length === 1 && Array.isArray(args[0])) throw new UnsupportedFeature("`formatted` with one list (the arguments would be ambiguous)", at);
        return printfText(object, args);
      }
      case "matches": {
        // The whole text must match (conformance case regex-basics).
        arity(1);
        const m = regex(stringArg(args, 0, "regex"), object, name);
        return new RegExp(`^(?:${m.source})$`).test(object);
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
        return readLines(object);
      }
      case "isInteger":
        arity(0);
        return parseInteger(object) !== null;
      case "toInteger": {
        arity(0);
        const n = parseInteger(object);
        if (n === null) throw new ScriptError(`For input string: "${javaTrim(object)}"`);
        return integer(n);
      }
      case "toBoolean":
        arity(0);
        return ["true", "y", "1"].includes(javaTrim(object).toLowerCase());
    }
  } catch (error) {
    if (error instanceof ScriptError && error.pos === null) throw new ScriptError(error.message, at);
    throw error;
  }
  const why = Object.hasOwn(UNSUPPORTED_GUIDE, name) ? UNSUPPORTED_GUIDE[name] : undefined;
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
