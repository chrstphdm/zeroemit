/**
 * Reader of the strict subset of `nextflow.config` that the browser mode
 * understands (ADR 0028): assignments (`params.a = 1`, `process.cpus = 2`),
 * blocks (`process { }`, `params { }`, `executor { }`, `env { }`…), selectors
 * (`withName: 'A|B' { }`, `withLabel: x { }`) and `profiles { name { } }`.
 * Values are literals: strings, numbers, booleans, null, lists, maps.
 *
 * What it does not read is refused with a message that guides (ADR 0027):
 * `includeConfig`, `def`, closures, variables, expressions. A quantity such as
 * `4.GB` or `1.h` reads as the text Nextflow prints for it (`'4 GB'`, `'1h'`).
 */
import { ScriptError, UnsupportedFeature } from "../runtime/errors.js";
import type { Position } from "../ast/nodes.js";
import { Decimal } from "../runtime/values.js";
import { memorySuffix } from "../runtime/memory.js";
import { durationSuffix } from "../runtime/duration.js";

export type ConfigValue = string | number | boolean | null | ConfigValue[];

/** A node of the configuration tree: a leaf value, or a scope that holds named children in order. */
export type ConfigNode = ConfigValue | ConfigScope;
export class ConfigScope {
  readonly children = new Map<string, ConfigNode>();
}

export interface ParsedConfig {
  /** The statements outside `profiles { }`, as a tree. */
  readonly base: ConfigScope;
  /** One tree per profile, in order of declaration. */
  readonly profiles: ReadonlyMap<string, ConfigScope>;
}

type Token = { kind: "ident" | "number" | "string" | "punct" | "end"; text: string; value?: string | number; pos: Position; newlineBefore: boolean };

/** `4.GB`, `1.5.h`: the text Nextflow prints for the quantity (`'4 GB'`, `'1h 30m'`), probed with `nextflow config -flat`. */
function quantityText(amount: string, unit: string, pos: Position): string {
  const [whole = "0", fraction = ""] = amount.split(".");
  const value = fraction === "" ? Number(whole) : new Decimal(BigInt(whole + fraction), fraction.length);
  const quantity = memorySuffix(value, unit, pos) ?? durationSuffix(value, unit, pos);
  if (quantity === undefined) throw new UnsupportedFeature(`The quantity unit \`${unit}\` in the configuration: use B, KB, MB, GB, TB, PB or ms, s, min, h, d`, pos);
  return quantity.text();
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;
  let newline = false;
  const advance = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (source[i] === "\n") {
        line++;
        col = 1;
      } else col++;
      i++;
    }
  };
  while (i < source.length) {
    const c = source[i]!;
    const pos: Position = { line, column: col };
    if (c === "\n") {
      newline = true;
      advance();
    } else if (/\s/.test(c)) advance();
    else if (source.startsWith("//", i)) while (i < source.length && source[i] !== "\n") advance();
    else if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      if (end === -1) throw new ScriptError(`nextflow.config:${line}:${col}: Unexpected end of file -- check for an unclosed comment`, pos);
      advance(end + 2 - i);
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i))![0];
      tokens.push({ kind: "ident", text: m, pos, newlineBefore: newline });
      newline = false;
      advance(m.length);
    } else if (/[0-9]/.test(c)) {
      const m = /^\d+(?:\.\d+)?/.exec(source.slice(i))![0];
      const after = source.slice(i + m.length);
      const suffix = /^\.([A-Za-z]+)/.exec(after);
      if (suffix !== null) {
        const text = quantityText(m, suffix[1]!, pos);
        tokens.push({ kind: "string", text: source.slice(i, i + m.length + suffix[0].length), value: text, pos, newlineBefore: newline });
        newline = false;
        advance(m.length + suffix[0].length);
        continue;
      }
      if (/^[eE_lLgGdDfFiI]/.test(after) || /^[0-9]*[xX]/.test(m)) throw new UnsupportedFeature("A number with an exponent or a suffix in the configuration", pos);
      tokens.push({ kind: "number", text: m, value: Number(m), pos, newlineBefore: newline });
      newline = false;
      advance(m.length);
    } else if (c === "'" || c === '"') {
      if (source.startsWith(c.repeat(3), i)) throw new UnsupportedFeature("A multi-line text in the configuration", pos);
      let j = i + 1;
      let text = "";
      while (j < source.length && source[j] !== c) {
        if (source[j] === "\n") throw new ScriptError(`nextflow.config:${line}:${col}: Unexpected end of line in a text`, pos);
        if (source[j] === "$" && c === '"') throw new UnsupportedFeature("A text with `$` in double quotes in the configuration (interpolation): use single quotes", pos);
        if (source[j] === "\\") {
          const next = source[j + 1];
          const simple: Record<string, string> = { n: "\n", t: "\t", "'": "'", '"': '"', "\\": "\\" };
          if (next === undefined || simple[next] === undefined) throw new UnsupportedFeature("An escape sequence other than \\n, \\t, \\', \\\" and \\\\ in the configuration", pos);
          text += simple[next];
          j += 2;
        } else text += source[j++];
      }
      if (j >= source.length) throw new ScriptError(`nextflow.config:${line}:${col}: Unexpected end of file -- check for an unclosed string`, pos);
      tokens.push({ kind: "string", text: source.slice(i, j + 1), value: text, pos, newlineBefore: newline });
      newline = false;
      advance(j + 1 - i);
    } else if ("{}[]=.:,;-()*+/%<>!?&|~^@$#`".includes(c)) {
      tokens.push({ kind: "punct", text: c, pos, newlineBefore: newline });
      newline = false;
      advance();
    } else throw new UnsupportedFeature(`The character '${c}' in the configuration`, pos);
  }
  tokens.push({ kind: "end", text: "", pos: { line, column: col }, newlineBefore: true });
  return tokens;
}

class Reader {
  private at = 0;
  constructor(private readonly tokens: Token[]) {}

  get peek(): Token {
    return this.tokens[this.at]!;
  }
  private next(): Token {
    return this.tokens[this.at++]!;
  }
  private fail(token: Token, expected: string): never {
    const found = token.kind === "end" ? "end of file" : `'${token.text}'`;
    throw new ScriptError(`nextflow.config:${token.pos.line}:${token.pos.column}: Unexpected ${found} -- expected ${expected}`, token.pos);
  }
  private expect(text: string): Token {
    if (this.peek.kind !== "punct" || this.peek.text !== text) this.fail(this.peek, `'${text}'`);
    return this.next();
  }
  private accept(text: string): boolean {
    if (this.peek.kind === "punct" && this.peek.text === text) {
      this.next();
      return true;
    }
    return false;
  }

  /** Statements up to the closing brace of the block (or the end of the file). */
  statements(scope: ConfigScope, profiles: Map<string, ConfigScope> | null, closing: boolean): void {
    for (;;) {
      while (this.accept(";"));
      const t = this.peek;
      if (t.kind === "end") {
        if (closing) this.fail(t, "'}'");
        return;
      }
      if (t.kind === "punct" && t.text === "}") {
        if (!closing) this.fail(t, "a statement");
        this.next();
        return;
      }
      if (t.kind !== "ident") this.fail(t, "a name");
      this.statement(scope, profiles);
    }
  }

  private statement(scope: ConfigScope, profiles: Map<string, ConfigScope> | null): void {
    const first = this.next();
    if (first.text === "includeConfig") throw new UnsupportedFeature("`includeConfig` (a level has a single configuration file)", first.pos);
    if (first.text === "def" || first.text === "if" || first.text === "final") throw new UnsupportedFeature(`\`${first.text}\` in the configuration`, first.pos);
    if ((first.text === "withName" || first.text === "withLabel") && this.peek.kind === "punct" && this.peek.text === ":") {
      this.next();
      const selector = this.next();
      const pattern = selector.kind === "string" ? (selector.value as string) : selector.kind === "ident" ? selector.text : this.fail(selector, "a selector");
      this.expect("{");
      const child = this.child(scope, `${first.text}:${pattern}`, first.pos);
      this.statements(child, null, true);
      return;
    }
    if (this.peek.kind === "punct" && this.peek.text === "{") {
      this.next();
      if (profiles !== null && first.text === "profiles") {
        this.profiles(profiles);
        return;
      }
      this.statements(this.child(scope, first.text, first.pos), null, true);
      return;
    }
    // A dotted path, then `=`.
    const path = [first.text];
    while (this.accept(".")) {
      const part = this.next();
      if (part.kind !== "ident") this.fail(part, "a name");
      path.push(part.text);
    }
    if (!this.accept("=")) this.fail(this.peek, "'=' or '{'");
    const value = this.value();
    let target = scope;
    for (const part of path.slice(0, -1)) target = this.child(target, part, first.pos);
    target.children.set(path.at(-1)!, value);
  }

  private profiles(profiles: Map<string, ConfigScope>): void {
    for (;;) {
      const t = this.next();
      if (t.kind === "punct" && t.text === "}") return;
      if (t.kind !== "ident") this.fail(t, "a profile name");
      this.expect("{");
      // A profile declared twice: the last declaration replaces the first (conformance case config-merge).
      const body = new ConfigScope();
      profiles.set(t.text, body);
      this.statements(body, null, true);
    }
  }

  private child(scope: ConfigScope, name: string, pos: Position): ConfigScope {
    const existing = scope.children.get(name);
    if (existing instanceof ConfigScope) return existing;
    if (existing !== undefined) throw new UnsupportedFeature(`The name '${name}' used both as a value and as a block in the configuration`, pos);
    const created = new ConfigScope();
    scope.children.set(name, created);
    return created;
  }

  private value(): ConfigNode {
    const t = this.next();
    if (t.kind === "string") return t.value as string;
    if (t.kind === "number") return t.value as number;
    if (t.kind === "punct" && t.text === "-") {
      const n = this.next();
      if (n.kind !== "number") this.fail(n, "a number");
      return -(n.value as number);
    }
    if (t.kind === "ident") {
      if (t.text === "true") return true;
      if (t.text === "false") return false;
      if (t.text === "null") return null;
      throw new UnsupportedFeature(`The name \`${t.text}\` in a configuration value (variables and calls)`, t.pos);
    }
    if (t.kind === "punct" && t.text === "{") throw new UnsupportedFeature("A closure in the configuration (dynamic values)", t.pos);
    if (t.kind === "punct" && t.text === "[") return this.list(t);
    return this.fail(t, "a value");
  }

  /** A list `[1, 2]`; a map `[a: 1]` is a scope. */
  private list(open: Token): ConfigNode {
    if (this.accept("]")) return [];
    if (this.peek.kind === "punct" && this.peek.text === ":") {
      this.next();
      this.expect("]");
      return new ConfigScope();
    }
    const isMap = (this.peek.kind === "ident" || this.peek.kind === "string") && this.tokens[this.at + 1]?.kind === "punct" && this.tokens[this.at + 1]!.text === ":";
    if (isMap) {
      const map = new ConfigScope();
      do {
        if (this.peek.kind === "punct" && this.peek.text === "]") break;
        const key = this.next();
        if (key.kind !== "ident" && key.kind !== "string") this.fail(key, "a key");
        this.expect(":");
        map.children.set(key.kind === "ident" ? key.text : (key.value as string), this.value());
      } while (this.accept(","));
      this.expect("]");
      return map;
    }
    const items: ConfigValue[] = [];
    do {
      if (this.peek.kind === "punct" && this.peek.text === "]") break;
      const item = this.value();
      if (item instanceof ConfigScope) throw new UnsupportedFeature("A map inside a list in the configuration", open.pos);
      items.push(item);
    } while (this.accept(","));
    this.expect("]");
    return items;
  }
}

export function parseConfig(source: string): ParsedConfig {
  const reader = new Reader(tokenize(source));
  const base = new ConfigScope();
  const profiles = new Map<string, ConfigScope>();
  reader.statements(base, profiles, false);
  return { base, profiles };
}
