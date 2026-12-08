/**
 * Generates the TypeScript parser from the official Nextflow grammar (ADR 0010).
 *
 * The grammar in `grammar/` is a verbatim copy of `modules/nf-lang/src/main/antlr`
 * at the tag pinned in `.nextflow-version`. Its embedded actions and predicates
 * are Java: this script rewrites them for the TypeScript target, writes the
 * adapted grammar to a temporary directory, runs antlr-ng, and writes the
 * result to `src/parser/generated/`.
 *
 * Usage: node scripts/generate-parser.ts
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const grammarDir = join(root, "grammar");
const outDir = join(root, "src", "parser", "generated");

const LEXER_HEADER = String.raw`
// Token is imported by the generated file.

/** A lexer error raised by an action of the grammar. */
export class LexerSyntaxError extends Error {
    readonly line: number;
    readonly column: number;
    constructor(message: string, line: number, column: number) {
        super(message);
        this.line = line;
        this.column = column;
    }
}

// Approximations of java.lang.Character, with Unicode properties.
const isUpperCase = (c: number) => /\p{Lu}/u.test(String.fromCodePoint(c));
const isJavaIdentifierStart = (c: number) => /[\p{L}\p{Nl}\p{Sc}\p{Pc}]/u.test(String.fromCodePoint(c));
const isJavaIdentifierPart = (c: number) => /[\p{L}\p{Nl}\p{Sc}\p{Pc}\p{Nd}\p{Mn}\p{Mc}]/u.test(String.fromCodePoint(c));
const toCodePoint = (hi: number, lo: number) => (hi - 0xd800) * 0x400 + (lo - 0xdc00) + 0x10000;
interface LookAhead { LA(i: number): number }
function isFollowedByJavaLetterInGString(cs: LookAhead): boolean {
    const c1 = cs.LA(1);
    if (c1 === 36) return false;
    const s1 = String.fromCharCode(c1);
    if (/[a-zA-Z_\x7b]/.test(s1)) return true;
    if (/[^\u0000-\u007F\uD800-\uDBFF]/.test(s1) && isJavaIdentifierPart(c1)) return true;
    const c2 = cs.LA(2);
    return /[\uD800-\uDBFF]/.test(s1) && /[\uDC00-\uDFFF]/.test(String.fromCharCode(c2)) && isJavaIdentifierPart(toCodePoint(c1, c2));
}
`;

const LEXER_MEMBERS = String.raw`
    private errorIgnored = false;
    private tokenIndex = 0;
    private lastTokenType = 0;
    private invalidDigitCount = 0;

    public override emitToken(token: Token): void {
        this.tokenIndex++;
        if (token.channel === Token.DEFAULT_CHANNEL) this.lastTokenType = token.type;
        super.emitToken(token);
    }

    private isRegexAllowed(): boolean {
        return ![
            ScriptLexer.RBRACE, ScriptLexer.RBRACK, ScriptLexer.RPAREN, ScriptLexer.GStringEnd,
            ScriptLexer.TdqGStringEnd, ScriptLexer.NullLiteral, ScriptLexer.StringLiteral,
            ScriptLexer.BooleanLiteral, ScriptLexer.IntegerLiteral, ScriptLexer.FloatingPointLiteral,
            ScriptLexer.Identifier, ScriptLexer.CapitalizedIdentifier,
        ].includes(this.lastTokenType);
    }

    private require(condition: boolean, message: string, offset: number, _toAttachPositionInfo: boolean): void {
        if (!condition) throw new LexerSyntaxError(message, this.line, this.column + 1 + offset);
    }
`;

const PARSER_MEMBERS = String.raw`
    private isValidDirective(context: ExpressionContext | null): boolean {
        if (!(context instanceof PathExprAltContext)) return false;
        const last = context.getChild(context.getChildCount() - 1);
        return last instanceof IdentifierPrmrAltContext || last instanceof PropertyPathExprAltContext;
    }
`;

/** Replaces the block `name { ... }` that starts a line (braces balanced). */
function replaceBlock(text: string, name: string, replacement: string): string {
  const start = new RegExp(`^${name.replace(/[@]/g, "\\$&")}\\s*\\{`, "m").exec(text);
  if (!start) throw new Error(`block '${name}' not found in the grammar`);
  let depth = 0;
  for (let k = text.indexOf("{", start.index); k < text.length; k++) {
    if (text[k] === "{") depth++;
    else if (text[k] === "}" && --depth === 0) return text.slice(0, start.index) + replacement + text.slice(k + 1);
  }
  throw new Error(`unbalanced block '${name}'`);
}

const JAVA_ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "0": "\0", "\\": "\\", "'": "'", '"': '"' };

/** Java char literals ('a', '\n') become char codes, outside string literals. */
function charLiterals(code: string): string {
  const parts = code.replaceAll(`'"'`, "34").split(/("(?:\\.|[^"\\])*")/);
  return parts
    .map((part, n) =>
      n % 2 === 1
        ? part
        : part.replace(/'(\\.|[^'\\])'/g, (_m, c: string) => {
            const ch = c.startsWith("\\") ? JAVA_ESCAPES[c.slice(1)] : c;
            if (ch === undefined) throw new Error(`unknown Java escape ${c}`);
            return String(ch.charCodeAt(0));
          }),
    )
    .join("");
}

/** Rewrites one Java action or predicate for the TypeScript target. */
function portAction(code: string): string {
  let out = code
    .replaceAll("_input", "this.inputStream")
    .replaceAll("getText()", "this.text")
    .replace(/\(char\)\s*/g, "")
    .replaceAll("Character.toCodePoint", "toCodePoint")
    .replaceAll("Character.isUpperCase", "isUpperCase")
    .replaceAll("Character.isJavaIdentifierStart", "isJavaIdentifierStart")
    .replaceAll("Character.isJavaIdentifierPart", "isJavaIdentifierPart")
    .replaceAll(`.replace("'", "\\\\'")`, `.replaceAll("'", "\\\\'")`);
  for (const member of ["require", "errorIgnored", "invalidDigitCount", "isRegexAllowed", "isValidDirective"]) {
    out = out.replace(new RegExp(`(?<![\\w.])${member}\\b`, "g"), `this.${member}`);
  }
  return charLiterals(out);
}

/** Rewrites every action `{ ... }` of the grammar, skipping comments, literals and sets. */
function portActions(text: string): string {
  const skip = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|\[(?:\\.|[^\]\\])*\]|\{/g;
  let out = "";
  let i = 0;
  for (let m = skip.exec(text); m !== null; m = skip.exec(text)) {
    out += text.slice(i, m.index);
    if (m[0] !== "{") {
      out += m[0];
      i = skip.lastIndex;
      continue;
    }
    let depth = 0;
    let k = m.index;
    for (; ; k++) {
      const c = text[k];
      if (c === undefined) throw new Error("unbalanced action");
      if (c === '"' || c === "'") {
        for (k++; text[k] !== c; k += text[k] === "\\" ? 2 : 1) if (k >= text.length) throw new Error("unterminated literal");
      } else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) break;
    }
    out += `{${portAction(text.slice(m.index + 1, k))}}`;
    i = k + 1;
    skip.lastIndex = i;
  }
  return out + text.slice(i);
}

function portLexer(text: string): string {
  let out = replaceBlock(text, "options", "");
  out = replaceBlock(out, "@header", `@header {${LEXER_HEADER}}`);
  out = replaceBlock(out, "@members", "@members {__MEMBERS__}");
  return portActions(out).replace("__MEMBERS__", LEXER_MEMBERS);
}

function portParser(text: string): string {
  let out = replaceBlock(text, "options", "options { tokenVocab = ScriptLexer; }");
  out = replaceBlock(out, "@header", "");
  out = replaceBlock(out, "@members", "@members {__MEMBERS__}");
  return portActions(out).replace("__MEMBERS__", PARSER_MEMBERS);
}

const BANNER = `// Generated by packages/sim/scripts/generate-parser.ts from the official
// Nextflow grammar (packages/sim/grammar, Apache-2.0, see NOTICE). Do not edit.
// @ts-nocheck
`;

const work = mkdtempSync(join(tmpdir(), "zeroemit-grammar-"));
try {
  writeFileSync(join(work, "ScriptLexer.g4"), portLexer(readFileSync(join(grammarDir, "ScriptLexer.g4"), "utf8")));
  writeFileSync(join(work, "ScriptParser.g4"), portParser(readFileSync(join(grammarDir, "ScriptParser.g4"), "utf8")));
  const gen = join(work, "gen");
  execFileSync(
    join(root, "node_modules", ".bin", "antlr-ng"),
    ["-Dlanguage=TypeScript", "--generate-listener", "false", "--generate-visitor", "false", "-w", "-o", gen, "ScriptLexer.g4", "ScriptParser.g4"],
    { cwd: work, stdio: "inherit" },
  );
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const name of ["ScriptLexer", "ScriptParser"]) {
    const code = readFileSync(join(gen, `${name}.ts`), "utf8").replace(/from "\.\/(\w+)"/g, 'from "./$1.js"');
    writeFileSync(join(outDir, `${name}.ts`), BANNER + code);
  }
  console.log(`parser generated in ${outDir}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
