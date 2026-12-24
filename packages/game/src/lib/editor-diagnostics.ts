import type { Diagnostic } from "@zeroemit/sim";

/** ANTLR counts code points from one, CodeMirror counts UTF-16 units from zero. */
export function columnOffset(text: string, column: number): number {
  return [...text].slice(0, Math.max(0, column - 1)).join("").length;
}

export function diagnosticWidth(rest: string, d: Diagnostic): number {
  const token = /^Unexpected input: '([^'\s]+)'$/.exec(d.message)?.[1];
  if (token && rest.startsWith(token)) return token.length;
  return /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest)?.[0].length ?? 1;
}

/** Only an arrow rejected by the parser can trigger advice about a closure. */
export function misplacedViewArrow(code: string, d: Diagnostic): boolean {
  if (d.message !== "Unexpected input: '->'") return false;
  const lines = code.split("\n", d.line);
  const line = lines.pop() ?? "";
  const at = columnOffset(line, d.column);
  if (!line.startsWith("->", at)) return false;
  lines.push(line.slice(0, at));
  return /\.view\s*\(\s*[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*\s*$/.test(lines.join("\n"));
}
