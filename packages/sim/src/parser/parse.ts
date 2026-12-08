/**
 * Parses a Nextflow script with the official grammar (ADR 0010) and reports
 * syntax errors the way Nextflow does: same positions, same messages.
 *
 * Ported from nextflow.script.parser (Nextflow 26.10.7, Apache-2.0):
 * `DescriptiveErrorStrategy`, and the parse driver of `ScriptAstBuilder`
 * (`buildCST`, `reparseScriptDeclaration`).
 */
import {
  BailErrorStrategy,
  BaseErrorListener,
  CharStream,
  CommonTokenStream,
  FailedPredicateException,
  InputMismatchException,
  NoViableAltException,
  ParseCancellationException,
  PredictionMode,
  Token,
  type ATNSimulator,
  type Parser,
  type RecognitionException,
  type Recognizer,
} from "antlr4ng";
import { LexerSyntaxError, ScriptLexer } from "./generated/ScriptLexer.js";
import {
  ArgumentsPathExprAltContext,
  ClosurePathExprAltContext,
  ClosureWithLabelsPathExprAltContext,
  ExpressionStmtAltContext,
  PathExprAltContext,
  ScriptParser,
  type CompilationUnitContext,
  type StatementContext,
} from "./generated/ScriptParser.js";

/** A diagnostic in the form of `nextflow lint`: 1-based line and column. */
export interface Diagnostic {
  severity: "error" | "warn";
  line: number;
  column: number;
  message: string;
}

export interface ParseOutput {
  /**
   * The parse tree, or null when parsing stopped at a syntax error. A process
   * or workflow with an invalid body is reported in `diagnostics` but keeps the
   * tree: Nextflow goes on checking the rest of the script.
   */
  tree: CompilationUnitContext | null;
  diagnostics: Diagnostic[];
}

const EOF_ERROR_MESSAGE = "Unexpected end of file -- check for an unclosed brace, bracket, parenthesis, or string";

/** Stops at the first error; reports it only in LL mode, with Nextflow's messages. */
class DescriptiveErrorStrategy extends BailErrorStrategy {
  override recover(recognizer: Parser, e: RecognitionException): never {
    // The Java version also stores `e` on every enclosing context; antlr4ng has
    // no such field, and nothing here reads it.
    if (recognizer.interpreter.predictionMode === PredictionMode.LL) {
      const atEof = e.offendingToken?.type === Token.EOF;
      if (e instanceof NoViableAltException) {
        notify(recognizer, atEof ? EOF_ERROR_MESSAGE : `Unexpected input: ${this.escapeWSAndQuote(e.offendingToken?.text ?? "<unknown input>")}`, e);
      } else if (e instanceof InputMismatchException) {
        notify(recognizer, atEof ? EOF_ERROR_MESSAGE : `Unexpected input: ${this.getTokenErrorDisplay(e.offendingToken)}`, e);
      } else if (e instanceof FailedPredicateException) {
        notify(recognizer, e.message, e);
      }
    }
    throw new ParseCancellationException(e);
  }

  override recoverInline(recognizer: Parser): never {
    return this.recover(recognizer, new InputMismatchException(recognizer));
  }

  override reportError(): void {}
}

function notify(recognizer: Parser, message: string, e: RecognitionException): void {
  recognizer.notifyErrorListeners(message, e.offendingToken, e);
}

class CollectErrors extends BaseErrorListener {
  readonly diagnostics: Diagnostic[] = [];

  override syntaxError<S extends Token, T extends ATNSimulator>(
    _recognizer: Recognizer<T>,
    _offendingSymbol: S | null,
    line: number,
    charPositionInLine: number,
    message: string,
  ): void {
    this.diagnostics.push({ severity: "error", line, column: charPositionInLine + 1, message });
  }
}

const SCRIPT_DEF_NAMES = ["agent", "process", "workflow", "output"];

export function parseScript(text: string): ParseOutput {
  const lexer = new ScriptLexer(CharStream.fromString(text));
  lexer.removeErrorListeners();
  const tokens = new CommonTokenStream(lexer);
  const errors = new CollectErrors();

  const newParser = (mode: number): ScriptParser => {
    const parser = new ScriptParser(tokens);
    parser.errorHandler = new DescriptiveErrorStrategy();
    parser.interpreter.predictionMode = mode;
    parser.removeErrorListeners();
    // Errors are only reported by the LL pass: an SLL failure may be a false alarm.
    if (mode === PredictionMode.LL) parser.addErrorListener(errors);
    return parser;
  };

  let tree: CompilationUnitContext;
  try {
    try {
      tree = newParser(PredictionMode.SLL).compilationUnit();
    } catch (e) {
      if (e instanceof LexerSyntaxError) throw e;
      tokens.seek(0);
      tree = newParser(PredictionMode.LL).compilationUnit();
    }
  } catch (e) {
    if (e instanceof LexerSyntaxError) return { tree: null, diagnostics: [{ severity: "error", line: e.line, column: e.column, message: e.message }] };
    if (e instanceof ParseCancellationException) return { tree: null, diagnostics: errors.diagnostics };
    throw e;
  }

  // A process or workflow with an invalid body parses as a statement (a method
  // call): parse it again as a declaration to report the real error.
  for (const item of tree.scriptDeclarationOrStatement()) {
    const statement = item.statement();
    const name = statement === null ? null : definitionName(statement);
    if (statement === null || name === null) continue;
    tokens.seek(statement.start!.tokenIndex);
    try {
      newParser(PredictionMode.LL).scriptDeclaration();
      errors.diagnostics.push({
        severity: "error",
        line: statement.start!.line,
        column: statement.start!.column + 1,
        message: `Invalid ${name} definition -- check for missing or out-of-order section labels`,
      });
    } catch (e) {
      if (!(e instanceof ParseCancellationException)) throw e;
    }
  }

  return { tree, diagnostics: errors.diagnostics };
}

/**
 * The name `process`, `workflow`, ... when the statement is a call of that
 * name, like `process foo { ... }` or `workflow { ... }`; null otherwise.
 * Nextflow tests the method name of the statement's AST node; this is the
 * same test on the parse tree.
 */
function definitionName(statement: StatementContext): string | null {
  if (!(statement instanceof ExpressionStmtAltContext)) return null;
  const expressionStatement = statement.expressionStatement();
  const expression = expressionStatement.expression();
  if (!(expression instanceof PathExprAltContext)) return null;
  const name = expression.primary().getText();
  if (!SCRIPT_DEF_NAMES.includes(name)) return null;
  const elements = expression.pathElement();
  const isCall = expressionStatement.argumentList() !== null
    ? elements.length === 0
    : elements.length > 0 &&
      elements.every(
        (e) => e instanceof ArgumentsPathExprAltContext || e instanceof ClosurePathExprAltContext || e instanceof ClosureWithLabelsPathExprAltContext,
      );
  return isCall ? name : null;
}
