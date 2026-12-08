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
import { ScriptParser, type CompilationUnitContext, type StatementContext } from "./generated/ScriptParser.js";

/** A diagnostic in the form of `nextflow lint`: 1-based line and column. */
export interface Diagnostic {
  severity: "error" | "warn";
  line: number;
  column: number;
  message: string;
}

export interface ParseOutput {
  /** The parse tree, or null when parsing stopped at a syntax error. */
  tree: CompilationUnitContext | null;
  diagnostics: Diagnostic[];
  /**
   * Parses a top-level statement again as a script declaration, to report
   * the syntax error that made `process foo { ... }` parse as a statement.
   * Returns that error, or null when the statement parses as a declaration.
   * (Java: `ScriptAstBuilder.reparseScriptDeclaration`.)
   */
  reparseAsDeclaration(statement: StatementContext): Diagnostic[];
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
    const none = () => [];
    if (e instanceof LexerSyntaxError) {
      return { tree: null, diagnostics: [{ severity: "error", line: e.line, column: e.column, message: e.message }], reparseAsDeclaration: none };
    }
    if (e instanceof ParseCancellationException) return { tree: null, diagnostics: errors.diagnostics, reparseAsDeclaration: none };
    throw e;
  }

  const reparseAsDeclaration = (statement: StatementContext): Diagnostic[] => {
    const found = new CollectErrors();
    const parser = newParser(PredictionMode.LL);
    parser.removeErrorListeners();
    parser.addErrorListener(found);
    tokens.seek(statement.start!.tokenIndex);
    try {
      parser.scriptDeclaration();
    } catch (e) {
      if (!(e instanceof ParseCancellationException)) throw e;
    }
    return found.diagnostics;
  };

  return { tree, diagnostics: errors.diagnostics, reparseAsDeclaration };
}
