/**
 * Diagnostics of a script, in the form and order of `nextflow lint`: errors
 * sorted by position, then warnings sorted by position (CmdLint).
 */
import { buildAst } from "./ast/build.js";
import type { ScriptNode } from "./ast/nodes.js";
import { checkScopes } from "./check/scope.js";
import { parseScript, type Diagnostic } from "./parser/parse.js";

export interface LintOutput {
  /** The AST, or null when the script has a syntax error. */
  script: ScriptNode | null;
  diagnostics: Diagnostic[];
}

export function lintScript(text: string): LintOutput {
  const parsed = parseScript(text);
  if (parsed.tree === null) return { script: null, diagnostics: sorted(parsed.diagnostics, []) };

  const built = buildAst({ ...parsed, tree: parsed.tree });
  const errors = [...parsed.diagnostics, ...built.errors];
  const warnings = [...built.warnings];
  if (built.script !== null) {
    const checked = checkScopes(built.script);
    errors.push(...checked.errors);
    warnings.push(...checked.warnings);
    if (errors.length === 0) errors.push(...checked.checkCallArity());
  }
  return { script: built.script, diagnostics: sorted(errors, warnings) };
}

function sorted(errors: Diagnostic[], warnings: Diagnostic[]): Diagnostic[] {
  const byPosition = (a: Diagnostic, b: Diagnostic) => a.line - b.line || a.column - b.column;
  return [...[...errors].sort(byPosition), ...[...warnings].sort(byPosition)];
}
