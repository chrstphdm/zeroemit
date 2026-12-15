/**
 * Builds the AST (`nodes.ts`) from the parse tree, and reports the errors
 * Nextflow reports while doing so.
 *
 * Port of `nextflow.script.parser.ScriptAstBuilder` (Nextflow 26.10.7,
 * Apache-2.0) for untyped scripts: typed processes and workflows need
 * `nextflow.enable.types`, which the simulator does not support, so typed
 * declarations get the same errors as in an untyped Nextflow script.
 * Positions follow the Java `ast(node, ctx)` calls: a node takes the start
 * of the context it was built from.
 */
import { ParserRuleContext, type TerminalNode, type Token } from "antlr4ng";
import type { Diagnostic, ParseOutput } from "../parser/parse.js";
import * as P from "../parser/generated/ScriptParser.js";
import type * as N from "./nodes.js";

export interface BuildOutput {
  /** Null when building stopped at an error that Nextflow treats as fatal. */
  script: N.ScriptNode | null;
  errors: Diagnostic[];
  warnings: Diagnostic[];
}

/** Error that stops the AST builder (Java: `throw createParsingFailedException`). */
class BuildFailure extends Error {
  readonly pos: N.Position;
  constructor(message: string, pos: N.Position) {
    super(message);
    this.pos = pos;
  }
}

const GROOVY_KEYWORDS = [
  "abstract", "assert", "break", "case", "class", "const", "continue", "default", "do", "extends", "final",
  "finally", "goto", "implements", "import", "interface", "native", "new", "package", "private", "protected",
  "public", "return", "static", "strictfp", "super", "switch", "synchronized", "this", "threadsafe", "throw",
  "throws", "transient", "try", "volatile", "while", "for", "if", "else", "catch", "instanceof", "def", "in",
  "var", "trait", "enum", "as", "true", "false", "null", "void", "boolean", "byte", "char", "short", "int",
  "float", "long", "double", "yield", "record", "sealed", "non-sealed", "permits",
];

const SCRIPT_DEF_NAMES = ["agent", "process", "workflow", "output"];

const ESCAPABLE_CHARS = "btnfrs\"'\\$\r\n";

export function pos(ctx: ParserRuleContext | TerminalNode | Token): N.Position {
  const token = ctx instanceof ParserRuleContext ? ctx.start! : "symbol" in ctx ? ctx.symbol : ctx;
  return { line: token.line, column: token.column + 1 };
}

/** Builds the AST of a script that parsed without syntax error. */
export function buildAst(parsed: ParseOutput & { tree: P.CompilationUnitContext }): BuildOutput {
  const builder = new Builder(parsed);
  try {
    const script = builder.compilationUnit(parsed.tree);
    return { script, errors: builder.errors, warnings: builder.warnings };
  } catch (e) {
    if (!(e instanceof BuildFailure)) throw e;
    builder.errors.push({ severity: "error", ...e.pos, message: e.message });
    return { script: null, errors: builder.errors, warnings: builder.warnings };
  }
}

class Builder {
  readonly errors: Diagnostic[] = [];
  readonly warnings: Diagnostic[] = [];
  private readonly parsed: ParseOutput;

  constructor(parsed: ParseOutput) {
    this.parsed = parsed;
  }

  private error(message: string, at: N.Position): void {
    this.errors.push({ severity: "error", line: at.line, column: at.column, message });
  }

  private warning(message: string, at: N.Position): void {
    this.warnings.push({ severity: "warn", line: at.line, column: at.column, message });
  }

  // -- script declarations ----------------------------------------------------

  compilationUnit(ctx: P.CompilationUnitContext): N.ScriptNode {
    const script: N.ScriptNode = {
      includes: [], paramsV1: [], params: null, workflows: [], processes: [], functions: [], outputs: null, opaque: [], entry: null,
    };
    const statements: N.Stmt[] = [];
    const statementContexts: P.StatementContext[] = [];
    const invalid = new Set<N.Stmt>();
    let hasDeclarations = false;

    for (const item of ctx.scriptDeclarationOrStatement()) {
      const decl = item.scriptDeclaration();
      if (decl !== null) hasDeclarations = this.scriptDeclaration(decl, script) || hasDeclarations;
      const stmtCtx = item.statement();
      if (stmtCtx !== null) {
        statements.push(this.statement(stmtCtx));
        statementContexts.push(stmtCtx);
      }
    }

    // A process or workflow with an invalid body parses as a call such as
    // `process(foo({ ... }))`: parse it again as a declaration to report why.
    statements.forEach((stmt, i) => {
      const name = stmt.kind === "expr" && stmt.expr.kind === "call" && stmt.expr.method.kind === "constant" ? stmt.expr.method.value : null;
      if (typeof name !== "string" || !SCRIPT_DEF_NAMES.includes(name)) return;
      const found = this.parsed.reparseAsDeclaration(statementContexts[i]!);
      if (found.length > 0) this.errors.push(...found);
      else this.error(`Invalid ${name} definition -- check for missing or out-of-order section labels`, stmt.pos);
      invalid.add(stmt);
      script.opaque.push({ kind: "opaque", what: "invalid", name: null, pos: stmt.pos });
      hasDeclarations = true;
    });

    if (hasDeclarations) {
      for (const stmt of statements) {
        if (!invalid.has(stmt)) {
          this.error("Statements cannot be mixed with script declarations -- move statements into a process, workflow, or function", stmt.pos);
        }
      }
    }
    if (script.entry === null && script.params !== null) this.error("Params block cannot be defined without an entry workflow", script.params.pos);
    if (script.entry === null && script.outputs !== null) this.error("Output block cannot be defined without an entry workflow", script.outputs.pos);

    const kept = statements.filter((s) => !invalid.has(s));
    if (kept.length > 0) {
      const main: N.BlockStmt = { kind: "block", statements: kept, scoped: true, pos: kept[0]!.pos };
      // Unnamed, hence an entry workflow for Nextflow (isEntry() is name == null),
      // but the script's entry point only when there is no declaration.
      const workflow = this.workflowNode(null, main, main.pos);
      script.workflows.push(workflow);
      if (!hasDeclarations) script.entry = workflow;
    }
    return script;
  }

  private workflowNode(name: string | null, main: N.Stmt, at: N.Position): N.WorkflowNode {
    return { kind: "workflow", name, entry: name === null, takes: [], main, emits: [], publishers: [], onComplete: null, onError: null, pos: at };
  }

  /** Returns true when the declaration counts as a script declaration. */
  private scriptDeclaration(ctx: P.ScriptDeclarationContext, script: N.ScriptNode): boolean {
    if (ctx instanceof P.FeatureFlagDeclAltContext) {
      const flag = ctx.featureFlagDeclaration();
      const value = this.expression(flag.expression());
      const at = pos(flag);
      if (value.kind !== "constant") this.error("Feature flag value must be a literal value (number, string, true/false)", at);
      script.opaque.push({ kind: "opaque", what: "featureFlag", name: flag.featureFlagName().getText(), pos: at });
    } else if (ctx instanceof P.EnumDefAltContext) {
      const def = ctx.enumDef();
      script.opaque.push({ kind: "opaque", what: "enum", name: def.identifier().getText(), pos: pos(def) });
    } else if (ctx instanceof P.FunctionDefAltContext) {
      script.functions.push(this.functionDef(ctx.functionDef()));
    } else if (ctx instanceof P.ImportDeclAltContext) {
      this.error("Groovy `import` declarations are not supported -- use fully-qualified name inline instead", pos(ctx));
      return false;
    } else if (ctx instanceof P.IncludeDeclAltContext) {
      script.includes.push(this.includeDeclaration(ctx.includeDeclaration()));
    } else if (ctx instanceof P.OutputDefAltContext) {
      const node = this.outputDef(ctx.outputDef());
      if (script.outputs !== null) this.error("Output block defined more than once", node.pos);
      script.outputs = node;
    } else if (ctx instanceof P.ParamsDefAltContext) {
      const node = this.paramsDef(ctx.paramsDef());
      if (script.params !== null) this.error("Params block defined more than once", node.pos);
      if (script.paramsV1.length > 0) this.error("Params block cannot be mixed with legacy parameter declarations", node.pos);
      script.params = node;
    } else if (ctx instanceof P.ParamDeclV1AltContext) {
      const node = this.paramDeclarationV1(ctx.paramDeclarationV1());
      if (script.params !== null) this.error("Legacy parameter declarations cannot be mixed with the params block", node.pos);
      script.paramsV1.push(node);
    } else if (ctx instanceof P.AgentDefAltContext) {
      const def = ctx.agentDef();
      script.opaque.push({ kind: "opaque", what: "agent", name: def._name!.getText(), pos: pos(def) });
    } else if (ctx instanceof P.ProcessDefAltContext) {
      const node = this.processDef(ctx.processDef());
      if (node !== null) script.processes.push(node);
    } else if (ctx instanceof P.RecordDefAltContext) {
      const def = ctx.recordDef();
      const at = pos(def);
      const body = def.recordBody();
      if (body === null) this.error("Missing record body", at);
      else for (const pair of body.nameTypePair()) {
        this.nameTypePair(pair);
        if (pair.type() === null) this.error("Missing field type", pos(pair));
      }
      script.opaque.push({ kind: "opaque", what: "record", name: def.identifier().getText(), pos: at });
    } else if (ctx instanceof P.WorkflowDefAltContext) {
      const node = this.workflowDef(ctx.workflowDef());
      if (node.entry) {
        if (script.entry !== null) this.error("Entry workflow defined more than once", node.pos);
        script.entry = node;
      }
      script.workflows.push(node);
    } else if (ctx instanceof P.IncompleteScriptDeclAltContext) {
      this.error("Incomplete declaration", pos(ctx.incompleteScriptDeclaration()));
      return false;
    } else {
      throw new BuildFailure(`Invalid script declaration: ${ctx.getText()}`, pos(ctx));
    }
    return true;
  }

  private paramsDef(ctx: P.ParamsDefContext): N.ParamsBlockNode {
    const params: N.Parameter[] = [];
    for (const decl of ctx.paramsBody()?.paramDeclaration() ?? []) {
      const stmt = decl.statement();
      if (stmt !== null) {
        this.error("Invalid parameter declaration", pos(stmt));
        continue;
      }
      const type = this.type(decl.type());
      const name = decl.identifier()!.getText();
      const expr = decl.expression();
      const param: N.Parameter = { name, type, defaultValue: expr === null ? null : this.expression(expr), pos: pos(decl) };
      this.checkInvalidVarName(name, param.pos);
      params.push(param);
    }
    return { kind: "params", params, pos: pos(ctx) };
  }

  private paramDeclarationV1(ctx: P.ParamDeclarationV1Context): N.ParamV1Node {
    let target: N.Expr = variable("params", null, pos(ctx.PARAMS()));
    for (const ident of ctx.identifier()) {
      const name = constant(ident.getText(), pos(ident));
      target = { kind: "property", object: target, property: name, safe: false, spread: false, parens: 0, pos: target.pos };
    }
    const value = this.expression(ctx.expression());
    return { kind: "paramV1", target, value, pos: pos(ctx) };
  }

  private includeDeclaration(ctx: P.IncludeDeclarationContext): N.IncludeNode {
    const source = this.string(ctx.stringLiteral());
    const entries = ctx.includeNames().includeName().map((it): N.IncludeEntry => ({
      name: it._name!.getText(),
      alias: it._alias?.getText() ?? null,
      pos: pos(it),
    }));
    return { kind: "include", source: String(source.value), entries, pos: pos(ctx) };
  }

  private processDef(ctx: P.ProcessDefContext): N.ProcessNode | null {
    const name = ctx._name!.getText();
    const at = pos(ctx);
    const body = ctx._body;
    if (body === undefined || body === null) {
      this.error("Missing process script body", at);
      return null;
    }
    const directives = this.processDirectives(body.processDirectives());
    const inputs = this.processInputsV1(body.processInputs());
    const stagers = body.processStage();
    for (const s of stagers?.statement() ?? []) this.statement(s);
    const outputs = this.processOutputsV1(body.processOutputs());
    const topics = this.processTopics(body.processTopics());
    const when = this.processWhen(body.processWhen());
    const type = this.processType(body.processExec());
    const blockStatements = body.blockStatements();
    const exec = blockStatements !== null ? this.blockStatements(blockStatements) : this.blockStatements(body.processExec()!.blockStatements());
    const stubCtx = body.processStub();
    const stub = stubCtx === null ? null : { ...this.blockStatements(stubCtx.blockStatements()), pos: pos(stubCtx) };

    if (stagers !== null) this.error("The `stage:` section is not supported in a legacy process", pos(stagers));
    if (topics !== null) this.error("The `topic:` section is not supported in a legacy process", topics);
    if (blockStatements !== null) {
      if (directives.length > 0 || body.processInputs() !== null || outputs.length > 0 || topics !== null) {
        this.error("The `script:` or `exec:` label is required when other sections are present", exec.pos);
      }
    }
    return { kind: "process", name, directives, inputs, outputs, when, type, exec, stub, pos: at };
  }

  private processDirectives(ctx: P.ProcessDirectivesContext | null): N.Stmt[] {
    if (ctx === null) return [];
    return ctx.statement().map((s) => this.checkDirective(this.statement(s), "Invalid process directive"));
  }

  private processInputsV1(ctx: P.ProcessInputsContext | null): N.Stmt[] {
    if (ctx === null) return [];
    const out: N.Stmt[] = [];
    for (const input of ctx.processInput()) {
      let result: N.Stmt;
      const stmt = input.statement();
      const ident = input.identifier();
      if (stmt !== null) result = this.statement(stmt);
      else if (ident !== null && input.type() === null) result = exprStmt(this.variableName(ident), pos(input));
      else {
        this.error("Typed input declaration is not allowed in legacy process -- set `nextflow.enable.types = true` to use typed processes in this script", pos(input));
        continue;
      }
      out.push(this.checkDirective(result, "Invalid process input"));
    }
    return out;
  }

  private processOutputsV1(ctx: P.ProcessOutputsContext | null): N.Stmt[] {
    if (ctx === null) return [];
    const out: N.Stmt[] = [];
    for (const output of ctx.processOutput()) {
      let result: N.Stmt;
      const stmt = output.statement();
      const pair = output.nameTypePair();
      if (stmt !== null) result = this.statement(stmt);
      else if (pair !== null && pair.type() === null && output.expression() === null) result = exprStmt(this.variableName(pair.identifier()), pos(output));
      else {
        this.error("Typed output declaration is not allowed in legacy process -- set `nextflow.enable.types = true` to use typed processes in this script", pos(output));
        continue;
      }
      out.push(this.checkDirective(result, "Invalid process output"));
    }
    return out;
  }

  /** Returns the position of the section when it has a valid topic statement (only checked, not kept). */
  private processTopics(ctx: P.ProcessTopicsContext | null): N.Position | null {
    if (ctx === null) return null;
    let valid = 0;
    for (const s of ctx.statement()) {
      const stmt = this.statement(s);
      const isTopic = stmt.kind === "expr" && stmt.expr.kind === "binary" && stmt.expr.op === ">>";
      if (isTopic) valid++;
      else this.error("Invalid process topic statement", stmt.pos);
    }
    return valid > 0 ? pos(ctx) : null;
  }

  /** Port of `checkDirective`: a directive is a call `name(args)`, or a bare name. */
  private checkDirective(stmt: N.Stmt, errorMessage: string): N.Stmt {
    if (stmt.kind !== "expr") {
      this.error(errorMessage, stmt.pos);
      return { kind: "empty", pos: stmt.pos };
    }
    const expr = stmt.expr;
    if (expr.kind === "variable") {
      const call: N.MethodCallExpr = {
        kind: "call", object: null, method: constant(expr.name, expr.pos), args: noArgs(stmt.pos),
        safe: false, spread: false, parens: 0, pos: stmt.pos,
      };
      return { ...stmt, expr: call };
    }
    if (expr.kind === "binary" && expr.op === "-" && expr.left.kind === "variable") {
      const value: N.UnaryExpr = { kind: "unary", op: "-", operand: expr.right, parens: 0, pos: expr.right.pos };
      const call: N.MethodCallExpr = {
        kind: "call", object: null, method: constant(expr.left.name, expr.left.pos),
        args: { named: [], positional: [value], pos: value.pos }, safe: false, spread: false, parens: 0, pos: stmt.pos,
      };
      return { ...stmt, expr: call };
    }
    if (expr.kind !== "call" || expr.object !== null || expr.method.kind !== "constant") {
      this.error(errorMessage, stmt.pos);
      return { kind: "empty", pos: stmt.pos };
    }
    return stmt;
  }

  private processWhen(ctx: P.ProcessWhenContext | null): N.Expr | null {
    if (ctx === null) return null;
    this.warning(
      "The `when` section is deprecated -- use conditional logic in the calling workflow, or the `process.when` config option to disable a process at runtime",
      pos(ctx.WHEN()),
    );
    return this.expression(ctx.expression());
  }

  private processType(ctx: P.ProcessExecContext | null): N.ProcessNode["type"] {
    if (ctx === null) return "script";
    if (ctx.EXEC() !== null) return "exec";
    const shell = ctx.SHELL();
    if (shell !== null) {
      this.warning("The `shell` block is deprecated, use `script` instead", pos(shell));
      return "shell";
    }
    return "script";
  }

  private workflowDef(ctx: P.WorkflowDefContext): N.WorkflowNode {
    const name = ctx._name?.getText() ?? null;
    const at = pos(ctx);
    const body = ctx._body;
    if (body === undefined || body === null) {
      return this.workflowNode(name, { kind: "empty", pos: at }, at);
    }
    const takes = this.workflowTakes(body._take ?? null);
    const main = body._main ? this.blockStatements(body._main) : null;
    const emits = this.workflowEmits(body._emit ?? null);
    const publishers = this.workflowPublishers(body._publish ?? null);
    const onComplete = body._onComplete ? this.blockStatements(body._onComplete) : null;
    const onError = body._onError ? this.blockStatements(body._onError) : null;

    if (name === null) {
      if (body._take) this.error("Entry workflow cannot have a take section", pos(body.TAKE()!));
      if (body._emit) this.error("Entry workflow cannot have an emit section", pos(body.EMIT()!));
    } else {
      if (body._publish) this.error("Named workflow cannot have a publish section", pos(body._publish));
      if (onComplete !== null) this.error("Named workflow cannot have an onComplete section", onComplete.pos);
      // Nextflow reports this one at the onComplete section (or nowhere when there is none).
      if (onError !== null) this.error("Named workflow cannot have an onError section", onComplete?.pos ?? { line: -1, column: -1 });
    }
    return {
      kind: "workflow", name, entry: name === null, takes, main: main ?? { kind: "empty", pos: at },
      emits, publishers, onComplete, onError, pos: at,
    };
  }

  private workflowTakes(ctx: P.WorkflowTakesContext | null): N.Parameter[] {
    if (ctx === null) return [];
    const out: N.Parameter[] = [];
    for (const take of ctx.workflowTake()) {
      const stmt = take.statement();
      if (stmt !== null) {
        this.error("Invalid workflow take", pos(stmt));
        continue;
      }
      if (take.type() !== null) {
        this.error("Typed input is not allowed in legacy workflow -- set `nextflow.enable.types = true` to use typed workflows in this script", pos(take));
        continue;
      }
      const name = take.identifier()!.getText();
      const param: N.Parameter = { name, type: null, defaultValue: null, pos: pos(take) };
      this.checkInvalidVarName(name, param.pos);
      out.push(param);
    }
    return out;
  }

  private workflowEmits(ctx: P.WorkflowEmitsContext | null): N.Stmt[] {
    if (ctx === null) return [];
    const out: N.Stmt[] = [];
    for (const emit of ctx.workflowEmit()) {
      let result: N.Stmt;
      const stmt = emit.statement();
      const pair = emit.nameTypePair();
      const expr = emit.expression();
      if (stmt !== null) {
        result = this.statement(stmt);
        if (!isEmitExpression(result)) {
          this.error("Invalid workflow emit -- must be a name, assignment, or expression", result.pos);
          continue;
        }
      } else if (expr !== null) {
        const target = this.nameTypePair(pair!);
        const source = this.expression(expr);
        result = { kind: "assignment", op: "=", target, source, pos: pos(emit) };
      } else {
        result = exprStmt(this.nameTypePair(pair!), pos(emit));
      }
      if (pair !== null && pair.type() !== null) {
        this.error("Typed output is not allowed in legacy workflow -- set `nextflow.enable.types = true` to use typed workflows in this script", result.pos);
        continue;
      }
      out.push({ ...result, pos: pos(emit) });
    }
    if (out.some(isEmitExpression) && out.length > 1) {
      this.error("Every emit must be assigned to a name when there are multiple emits", pos(ctx));
    }
    return out;
  }

  private workflowPublishers(ctx: P.WorkflowPublishersContext | null): N.Stmt[] {
    if (ctx === null) return [];
    const out: N.Stmt[] = [];
    for (const emit of ctx.workflowEmit()) {
      const stmt = emit.statement();
      if (stmt !== null) {
        this.error("Invalid workflow publish statement -- must be an assignment", pos(stmt));
        continue;
      }
      const pair = emit.nameTypePair()!;
      const target = this.nameTypePair(pair);
      const expr = emit.expression();
      if (expr === null) {
        this.error("Invalid workflow publish statement -- must be an assignment", target.pos);
        continue;
      }
      if (pair.type() !== null) {
        this.warning("Workflow output type should be declared in the output block -- the type annotation in the publish statement is ignored", target.pos);
      }
      const source = this.expression(expr);
      out.push({ kind: "assignment", op: "=", target, source, pos: pos(emit) });
    }
    return out;
  }

  private outputDef(ctx: P.OutputDefContext): N.OutputBlockNode {
    const outputs: N.OutputNode[] = [];
    for (const decl of ctx.outputBody()?.outputDeclaration() ?? []) {
      const stmt = decl.statement();
      if (stmt !== null) {
        this.error("Invalid output declaration", this.statement(stmt).pos);
        continue;
      }
      const name = decl.identifier()!.getText();
      const node: N.OutputNode = { name, type: this.type(decl.type()), body: this.blockStatements(decl.blockStatements()), pos: pos(decl) };
      this.checkInvalidVarName(name, node.pos);
      outputs.push(node);
    }
    return { kind: "output", outputs, pos: pos(ctx) };
  }

  private functionDef(ctx: P.FunctionDefContext): N.FunctionNode {
    const name = ctx.identifier().getText();
    const params = this.formalParameterList(ctx.formalParameterList());
    const typeCtx = ctx.type();
    const returnType = typeCtx !== null ? this.type(typeCtx) : this.legacyType(ctx.legacyType());
    const body = this.blockStatements(ctx.blockStatements());
    const node: N.FunctionNode = { kind: "function", name, params, returnType, body, pos: pos(ctx) };
    this.checkInvalidVarName(name, node.pos);
    return node;
  }

  // -- statements -------------------------------------------------------------

  statement(ctx: P.StatementContext): N.Stmt {
    const at = pos(ctx);
    if (ctx instanceof P.IfElseStmtAltContext) {
      const c = ctx.ifElseStatement();
      const condition = this.parExpression(c.parExpression());
      const then = this.statementOrBlock(c._tb!);
      const otherwise = c.ELSE() !== null ? this.statementOrBlock(c._fb!) : null;
      return { kind: "if", condition, then, otherwise, pos: at };
    }
    if (ctx instanceof P.TryCatchStmtAltContext) {
      const c = ctx.tryCatchStatement();
      const body = this.statementOrBlock(c.statementOrBlock());
      const catches: N.TryCatchStmt["catches"] = [];
      for (const clause of c.catchClause()) {
        // One catch per type, each with its own copy of the body, as in Java.
        const variable = clause.catchVariable();
        const types = variable.catchTypes();
        const typeRefs = types === null ? [null] : types.qualifiedClassName().map((q) => this.qualifiedClassName(q));
        const params = typeRefs.map((type): N.Parameter => {
          const ident = variable.identifier();
          const param: N.Parameter = { name: ident.getText(), type, defaultValue: null, pos: pos(ident) };
          this.checkInvalidVarName(param.name, param.pos);
          return param;
        });
        for (const param of params) catches.push({ param, body: this.statementOrBlock(clause.statementOrBlock()), pos: pos(clause) });
      }
      return { kind: "try", body, catches, pos: at };
    }
    if (ctx instanceof P.ReturnStmtAltContext) {
      const e = ctx.expression();
      return { kind: "return", expr: e === null ? null : this.expression(e), pos: at };
    }
    if (ctx instanceof P.ThrowStmtAltContext) return { kind: "throw", expr: this.expression(ctx.expression()), pos: at };
    if (ctx instanceof P.AssertStmtAltContext) {
      const c = ctx.assertStatement();
      const condition = this.expression(c._condition!);
      const first = ctx.start;
      const last = c._condition!.stop;
      const source = first !== null && last !== null && first.inputStream !== null ? first.inputStream.getTextFromRange(first.start, last.stop) : null;
      return { kind: "assert", condition, message: c._message ? this.expression(c._message) : null, source, pos: at };
    }
    if (ctx instanceof P.VariableDeclarationStmtAltContext) return { ...this.variableDeclaration(ctx.variableDeclaration()), pos: at };
    if (ctx instanceof P.MultipleAssignmentStmtAltContext) {
      const c = ctx.multipleAssignmentStatement();
      const names = c.variableNames();
      const items = names.identifier().map((i) => this.variableName(i));
      const target: N.TupleExpr = { kind: "tuple", items, parens: 0, pos: pos(names) };
      return { kind: "assignment", op: "=", target, source: this.expression(c.expression()), pos: at };
    }
    if (ctx instanceof P.AssignmentStmtAltContext) return { ...this.assignment(ctx.assignmentStatement()), pos: at };
    if (ctx instanceof P.ExpressionStmtAltContext) {
      const c = ctx.expressionStatement();
      const base = this.expression(c.expression());
      const argList = c.argumentList();
      const expr = argList !== null ? this.methodCall(base, this.argumentList(argList)) : base;
      return exprStmt(expr, at);
    }
    if (ctx instanceof P.EmptyStmtAltContext) return { kind: "empty", pos: at };
    throw new BuildFailure(`Invalid statement: ${ctx.getText()}`, at);
  }

  private statementOrBlock(ctx: P.StatementOrBlockContext): N.Stmt {
    const stmt = ctx.statement();
    return stmt !== null ? this.statement(stmt) : this.blockStatements(ctx.blockStatements());
  }

  blockStatements(ctx: P.BlockStatementsContext | null): N.BlockStmt {
    if (ctx === null) return { kind: "block", statements: [], scoped: true, pos: { line: -1, column: -1 } };
    return { kind: "block", statements: ctx.statement().map((s) => this.statement(s)), scoped: true, pos: pos(ctx) };
  }

  /** Targets are built before the initializer, as in Java, so errors come in the same order. */
  private variableDeclaration(ctx: P.VariableDeclarationContext): N.DeclarationStmt {
    const at = pos(ctx);
    const init = () => (ctx._initializer ? this.expression(ctx._initializer) : null);
    const pairs = ctx.nameTypePairs();
    if (pairs !== null) {
      const targets = pairs.nameTypePair().map((p) => this.nameTypePair(p));
      return { kind: "declaration", targets, multiple: true, init: init(), pos: at };
    }
    const pair = ctx.nameTypePair();
    if (pair !== null) {
      const targets = [this.nameTypePair(pair)];
      return { kind: "declaration", targets, multiple: false, init: init(), pos: at };
    }
    const target = this.variableName(ctx.identifier()!);
    target.type = this.legacyType(ctx.legacyType());
    return { kind: "declaration", targets: [target], multiple: false, init: init(), pos: at };
  }

  private nameTypePair(ctx: P.NameTypePairContext): N.VariableExpr {
    const name = ctx.identifier().getText();
    const result = variable(name, this.type(ctx.type()), pos(ctx));
    this.checkInvalidVarName(name, result.pos);
    return result;
  }

  private variableName(ctx: P.IdentifierContext): N.VariableExpr {
    const name = ctx.getText();
    const result = variable(name, null, pos(ctx));
    this.checkInvalidVarName(name, result.pos);
    return result;
  }

  private checkInvalidVarName(name: string, at: N.Position): void {
    if (name === "_") this.error("`_` is not allowed as an identifier because it is reserved for future use", at);
    if (!GROOVY_KEYWORDS.includes(name)) return;
    if (name === "for" || name === "while") this.error(`\`${name}\` loops are no longer supported`, at);
    else if (name === "switch") this.error("`switch` statements are no longer supported", at);
    else this.error(`\`${name}\` is not allowed as an identifier because it is a Groovy keyword`, at);
  }

  private assignment(ctx: P.AssignmentStatementContext): N.AssignmentStmt {
    const target = this.expression(ctx._target!);
    const op = ctx._op!.text!;
    const at = pos(ctx);
    if (target.kind === "variable" && target.parens > 0) {
      if (target.parens > 1) throw new BuildFailure("Nested parenthesis is not allowed in multiple assignment, e.g. ((a)) = b", at);
      const tuple: N.TupleExpr = { kind: "tuple", items: [target], parens: 0, pos: pos(ctx._target!) };
      return { kind: "assignment", op, target: tuple, source: this.expression(ctx._source!), pos: at };
    }
    if ((target.kind === "variable" && target.parens === 0) || target.kind === "property" || target.kind === "index") {
      return { kind: "assignment", op, target, source: this.expression(ctx._source!), pos: at };
    }
    throw new BuildFailure("Invalid assignment target -- must be a variable, index, or property expression", at);
  }

  // -- expressions --------------------------------------------------------------

  expression(ctx: P.ExpressionContext): N.Expr {
    const at = pos(ctx);
    const binary = (left: P.ExpressionContext, op: Token, right: P.ExpressionContext): N.Expr => ({
      kind: "binary", op: op.text!, left: this.expression(left), right: this.expression(right), parens: 0, pos: at,
    });

    if (ctx instanceof P.PathExprAltContext) return at_(this.pathExpression(ctx), at);
    if (
      ctx instanceof P.AddSubExprAltContext || ctx instanceof P.BitwiseAndExprAltContext || ctx instanceof P.BitwiseOrExprAltContext ||
      ctx instanceof P.EqualityExprAltContext || ctx instanceof P.ExclusiveOrExprAltContext || ctx instanceof P.LogicalAndExprAltContext ||
      ctx instanceof P.LogicalOrExprAltContext || ctx instanceof P.MultDivExprAltContext || ctx instanceof P.PowerExprAltContext ||
      ctx instanceof P.RegexExprAltContext || ctx instanceof P.RelationalExprAltContext
    ) {
      return binary(ctx._left!, ctx._op!, ctx._right!);
    }
    if (ctx instanceof P.ConditionalExprAltContext) {
      if (ctx.ELVIS() !== null) {
        return { kind: "elvis", value: this.expression(ctx._condition!), otherwise: this.expression(ctx._fb!), parens: 0, pos: at };
      }
      const condition = this.expression(ctx._condition!);
      return { kind: "ternary", condition, then: this.expression(ctx._tb!), otherwise: this.expression(ctx._fb!), parens: 0, pos: at };
    }
    if (ctx instanceof P.RelationalCastExprAltContext) {
      const expr = this.expression(ctx.expression());
      return { kind: "cast", type: this.type(ctx.type())!, expr, parens: 0, pos: at };
    }
    if (ctx instanceof P.RelationalTypeExprAltContext) {
      const expr = this.expression(ctx._left!);
      return { kind: "instanceof", expr, type: this.type(ctx.type())!, negated: ctx._op!.text === "!instanceof", parens: 0, pos: at };
    }
    if (ctx instanceof P.ShiftExprAltContext) {
      const left = this.expression(ctx._left!);
      const right = this.expression(ctx._right!);
      if (ctx._riOp) return { kind: "range", from: left, to: right, inclusive: true, parens: 0, pos: at };
      if (ctx._reOp) return { kind: "range", from: left, to: right, inclusive: false, parens: 0, pos: at };
      const op = ctx._dlOp ? "<<" : ctx._tgOp ? ">>>" : ">>";
      return { kind: "binary", op, left, right, parens: 0, pos: at };
    }
    if (ctx instanceof P.UnaryAddExprAltContext) {
      return { kind: "unary", op: ctx._op!.text === "-" ? "-" : "+", operand: this.expression(ctx.expression()), parens: 0, pos: at };
    }
    if (ctx instanceof P.UnaryNotExprAltContext) {
      return { kind: "unary", op: ctx._op!.text === "!" ? "!" : "~", operand: this.expression(ctx.expression()), parens: 0, pos: at };
    }
    if (ctx instanceof P.IncompleteExprAltContext) {
      const object = this.expression(ctx.expression());
      const result: N.PropertyExpr = { kind: "property", object, property: constant("", at), safe: false, spread: false, parens: 0, pos: at };
      this.error("Incomplete expression", at);
      return result;
    }
    throw new BuildFailure(`Invalid expression: ${ctx.getText()}`, at);
  }

  private parExpression(ctx: P.ParExpressionContext): N.Expr {
    const expr = this.expression(ctx.expression());
    expr.parens++;
    return expr;
  }

  private pathExpression(ctx: P.PathExprAltContext): N.Expr {
    let expr = this.primary(ctx.primary());
    for (const el of ctx.pathElement()) expr = this.pathElement(expr, el);
    return expr;
  }

  private pathElement(expr: N.Expr, ctx: P.PathElementContext): N.Expr {
    const start = expr.pos;
    if (ctx instanceof P.PropertyPathExprAltContext) {
      const property = this.namedProperty(ctx.namedProperty());
      const spread = ctx.SPREAD_DOT() !== null;
      return { kind: "property", object: expr, property, safe: ctx.SAFE_DOT() !== null || spread, spread, parens: 0, pos: start };
    }
    if (ctx instanceof P.ClosurePathExprAltContext) return at_(this.pathClosureElement(expr, this.closure(ctx.closure())), start);
    if (ctx instanceof P.ClosureWithLabelsPathExprAltContext) {
      return at_(this.pathClosureElement(expr, this.closureWithLabels(ctx.closureWithLabels())), start);
    }
    if (ctx instanceof P.ArgumentsPathExprAltContext) {
      const args = this.argumentList(ctx.arguments().argumentList());
      return at_(this.methodCall(expr, args), start);
    }
    if (ctx instanceof P.IndexPathExprAltContext) {
      const elements = ctx.indexPropertyArgs().expressionList().expression().map((e) => this.expression(e));
      const at = pos(ctx.indexPropertyArgs());
      const index: N.Expr = elements.length > 1 ? { kind: "list", items: elements, parens: 0, pos: at } : at_(elements[0]!, at);
      return { kind: "index", object: expr, index, parens: 0, pos: start };
    }
    throw new BuildFailure(`Invalid expression: ${ctx.getText()}`, pos(ctx));
  }

  private pathClosureElement(expr: N.Expr, closure: N.ClosureExpr): N.Expr {
    if (expr.kind === "call") {
      expr.args.positional.push(closure);
      return expr;
    }
    const args: N.Arguments = { named: [], positional: [closure], pos: closure.pos };
    if (expr.kind === "property") return this.propMethodCall(expr, args);
    if (isConstMethodName(expr)) return this.thisMethodCall(expr, args);
    return this.callMethodCall(expr, args);
  }

  private methodCall(caller: N.Expr, args: N.Arguments): N.Expr {
    if (caller.parens > 0) return this.callMethodCall(caller, args);
    if (caller.kind === "property") return this.propMethodCall(caller, args);
    if (isConstMethodName(caller)) return this.thisMethodCall(caller, args);
    return this.callMethodCall(caller, args);
  }

  private propMethodCall(caller: N.PropertyExpr, args: N.Arguments): N.MethodCallExpr {
    return {
      kind: "call", object: caller.object, method: caller.property, args,
      safe: caller.spread ? false : caller.safe, spread: caller.spread, parens: 0, pos: caller.pos,
    };
  }

  private thisMethodCall(caller: N.Expr, args: N.Arguments): N.MethodCallExpr {
    const method = caller.kind === "variable" ? constant(caller.name, caller.pos) : caller;
    return { kind: "call", object: null, method, args, safe: false, spread: false, parens: 0, pos: caller.pos };
  }

  private callMethodCall(caller: N.Expr, args: N.Arguments): N.MethodCallExpr {
    return { kind: "call", object: caller, method: constant("call", caller.pos), args, safe: false, spread: false, parens: 0, pos: caller.pos };
  }

  private argumentList(ctx: P.ArgumentListContext | null): N.Arguments {
    if (ctx === null) return noArgs({ line: -1, column: -1 });
    const named: N.MapEntryExpr[] = [];
    const positional: N.Expr[] = [];
    for (const el of ctx.argumentListElement()) {
      const e = el.expression();
      if (e !== null) {
        positional.push(this.expression(e));
        continue;
      }
      const arg = el.namedArg()!;
      const key = this.namedProperty(arg.namedProperty());
      const value = this.expression(arg.expression());
      const entry: N.MapEntryExpr = { kind: "mapEntry", key, value, parens: 0, pos: pos(arg) };
      const name = key.kind === "constant" ? String(key.value) : key.kind === "gstring" ? key.verbatim : "";
      if (named.some((n) => n.key.kind === "constant" && String(n.key.value) === name)) {
        throw new BuildFailure(`Duplicated named argument '${name}' found`, entry.pos);
      }
      named.push(entry);
    }
    return { named, positional, pos: pos(ctx) };
  }

  private namedProperty(ctx: P.NamedPropertyContext): N.Expr {
    const at = pos(ctx);
    const keywords = ctx.keywords();
    if (keywords !== null) return constant(keywords.getText(), at);
    const ident = ctx.identifier();
    if (ident !== null) return constant(ident.getText(), at);
    return at_(this.string(ctx.stringLiteral()!), at);
  }

  private primary(ctx: P.PrimaryContext): N.Expr {
    const at = pos(ctx);
    if (ctx instanceof P.IdentifierPrmrAltContext) return at_(this.variableName(ctx.identifier()), at);
    if (ctx instanceof P.LiteralPrmrAltContext) return at_(this.literal(ctx.literal()), at);
    if (ctx instanceof P.GstringPrmrAltContext) return at_(this.gstring(ctx.gstring()), at);
    if (ctx instanceof P.NewPrmrAltContext) {
      const creator = ctx.creator();
      const type = this.createdName(creator.createdName());
      const args = this.argumentList(creator.arguments().argumentList());
      return { kind: "new", type, args, parens: 0, pos: at };
    }
    if (ctx instanceof P.ParenPrmrAltContext) return at_(this.parExpression(ctx.parExpression()), at);
    if (ctx instanceof P.ClosurePrmrAltContext) return at_(this.closure(ctx.closure()), at);
    if (ctx instanceof P.ListPrmrAltContext) return at_(this.list(ctx.list()), at);
    if (ctx instanceof P.MapPrmrAltContext) return at_(this.map(ctx.map()), at);
    if (ctx instanceof P.BuiltInTypePrmrAltContext) return variable(ctx.getText(), null, at);
    throw new BuildFailure(`Invalid expression: ${ctx.getText()}`, at);
  }

  private literal(ctx: P.LiteralContext): N.Expr {
    const at = pos(ctx);
    const text = ctx.getText();
    if (ctx instanceof P.IntegerLiteralAltContext) return { ...constant(parseInteger(text), at), verbatim: text };
    if (ctx instanceof P.FloatingPointLiteralAltContext) return { ...constant(parseDecimal(text), at), verbatim: text };
    if (ctx instanceof P.StringLiteralAltContext) return at_(this.string(ctx.stringLiteral()), at);
    if (ctx instanceof P.BooleanLiteralAltContext) return constant(text === "true", at);
    if (ctx instanceof P.NullLiteralAltContext) return constant(null, at);
    throw new BuildFailure(`Invalid expression: ${text}`, at);
  }

  private string(ctx: P.StringLiteralContext): N.ConstantExpr {
    const text = ctx.getText();
    const at = pos(ctx);
    this.checkEscapes(text, at, text.startsWith("/"));
    return { ...constant(stringLiteral(text), at), verbatim: text };
  }

  /** Port of `EscapeUtils.checkEscapes`. */
  private checkEscapes(text: string, at: N.Position, slashy: boolean): void {
    if (slashy || !text.includes("\\")) return;
    let { line, column } = at;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === "\n") {
        line++;
        column = 1;
      } else if (c === "\\" && i + 1 < text.length) {
        const next = text[i + 1]!;
        if (!isEscapable(text, i + 1)) this.error(`Invalid escape sequence: '\\${next}'`, { line, column });
        i++;
        if (next === "\n") {
          line++;
          column = 1;
        } else column += 2;
      } else column++;
    }
  }

  private gstring(ctx: P.GstringContext): N.GStringExpr {
    const text = ctx.getText();
    const quote = text.startsWith('"""') ? '"""' : '"';
    const strings: string[] = [];
    const values: N.Expr[] = [];
    let needString = true;
    const appendString = (s: string) => {
      strings.push(s);
      needString = false;
    };
    const appendValue = (v: N.Expr) => {
      if (needString) strings.push("");
      values.push(v);
      needString = true;
    };
    const parts: ParserRuleContext[] = [...ctx.gstringDqPart(), ...ctx.gstringTdqPart()];
    for (const part of parts) {
      if (part instanceof P.GstringDqTextAltContext || part instanceof P.GstringTdqTextAltContext) {
        const partText = part.getText();
        this.checkEscapes(partText, pos(part), false);
        appendString(stringLiteral(quote + partText + quote));
      } else if (part instanceof P.GstringDqPathAltContext || part instanceof P.GstringTdqPathAltContext) {
        appendValue(gstringPath(part));
      } else if (part instanceof P.GstringDqExprAltContext || part instanceof P.GstringTdqExprAltContext) {
        appendValue(this.expression(part.expression()));
      }
    }
    return { kind: "gstring", strings, values, verbatim: stringLiteral(text), parens: 0, pos: pos(ctx) };
  }

  private closure(ctx: P.ClosureContext): N.ClosureExpr {
    const params = this.formalParameterList(ctx.formalParameterList());
    const body = this.blockStatements(ctx.blockStatements());
    return { kind: "closure", params, body, parens: 0, pos: pos(ctx) };
  }

  private closureWithLabels(ctx: P.ClosureWithLabelsContext): N.ClosureExpr {
    const params = this.formalParameterList(ctx.formalParameterList());
    const block = ctx.blockStatementsWithLabels();
    const statements = block.statementOrLabeled().map((s) => this.statementOrLabeled(s));
    return { kind: "closure", params, body: { kind: "block", statements, scoped: true, pos: pos(block) }, parens: 0, pos: pos(ctx) };
  }

  private statementOrLabeled(ctx: P.StatementOrLabeledContext): N.Stmt {
    const ident = ctx.identifier();
    if (ident !== null) {
      const result = this.statementOrLabeled(ctx.statementOrLabeled()!);
      if (result.kind === "expr") result.labels.unshift(ident.getText());
      return result;
    }
    return this.statement(ctx.statement()!);
  }

  private list(ctx: P.ListContext): N.ListExpr {
    const comma = ctx.COMMA();
    const exprs = ctx.expressionList();
    if (comma !== null && exprs === null) throw new BuildFailure("Empty list literal should not contain any comma(,)", pos(comma));
    return { kind: "list", items: exprs === null ? [] : exprs.expression().map((e) => this.expression(e)), parens: 0, pos: pos(ctx) };
  }

  private map(ctx: P.MapContext): N.MapExpr {
    const list = ctx.mapEntryList();
    if (list === null) return { kind: "map", entries: [], parens: 0, pos: pos(ctx) };
    const entries = list.mapEntry().map((entry): N.MapEntryExpr => {
      const key = this.mapEntryLabel(entry.mapEntryLabel());
      const value = this.expression(entry.expression());
      return { kind: "mapEntry", key, value, parens: 0, pos: pos(entry) };
    });
    return { kind: "map", entries, parens: 0, pos: pos(ctx) };
  }

  private mapEntryLabel(ctx: P.MapEntryLabelContext): N.Expr {
    const keywords = ctx.keywords();
    if (keywords !== null) return constant(keywords.getText(), pos(ctx));
    const expr = this.primary(ctx.primary()!);
    if (expr.kind === "variable" && expr.parens === 0) return constant(expr.name, expr.pos);
    return at_(expr, pos(ctx));
  }

  private formalParameterList(ctx: P.FormalParameterListContext | null): N.Parameter[] {
    if (ctx === null) return [];
    return ctx.formalParameter().map((p) => {
      const typeCtx = p.type();
      const type = typeCtx !== null ? this.type(typeCtx) : this.legacyType(p.legacyType());
      const name = p.identifier().getText();
      const e = p.expression();
      const param: N.Parameter = { name, type, defaultValue: e === null ? null : this.expression(e), pos: pos(p) };
      this.checkInvalidVarName(name, param.pos);
      return param;
    });
  }

  // -- types --------------------------------------------------------------------

  private type(ctx: P.TypeContext | null): N.TypeRef | null {
    if (ctx === null) return null;
    const primitive = ctx.primitiveType();
    if (primitive !== null) return { name: primitive.getText(), args: [], nullable: false, pos: pos(primitive) };
    const result = this.qualifiedClassName(ctx.qualifiedClassName()!);
    const args = ctx.typeArguments();
    if (args !== null) result.args = this.typeArguments(args);
    result.nullable = ctx.QUESTION() !== null;
    result.pos = pos(ctx);
    return result;
  }

  private legacyType(ctx: P.LegacyTypeContext | null): N.TypeRef | null {
    if (ctx === null) return null;
    const base = this.type(ctx.type());
    if (base === null) return null;
    const dims = ctx.LBRACK().length;
    return dims === 0 ? base : { ...base, name: base.name + "[]".repeat(dims) };
  }

  private qualifiedClassName(ctx: P.QualifiedClassNameContext): N.TypeRef {
    return { name: ctx.getText(), args: [], nullable: false, pos: pos(ctx) };
  }

  private createdName(ctx: P.CreatedNameContext): N.TypeRef {
    const primitive = ctx.primitiveType();
    if (primitive !== null) return { name: primitive.getText(), args: [], nullable: false, pos: pos(primitive) };
    const result = this.qualifiedClassName(ctx.qualifiedClassName()!);
    const args = ctx.typeArguments();
    if (args !== null) result.args = this.typeArguments(args);
    return result;
  }

  private typeArguments(ctx: P.TypeArgumentsContext): N.TypeRef[] {
    return ctx.typeArgument().map((a) => {
      const t = a.type();
      return t === null ? { name: "?", args: [], nullable: false, pos: pos(a) } : this.type(t)!;
    });
  }
}

// -- helpers --------------------------------------------------------------------

function variable(name: string, type: N.TypeRef | null, at: N.Position): N.VariableExpr {
  return { kind: "variable", name, type, parens: 0, pos: at };
}

function constant(value: N.ConstantExpr["value"], at: N.Position): N.ConstantExpr {
  return { kind: "constant", value, parens: 0, pos: at };
}

function exprStmt(expr: N.Expr, at: N.Position): N.ExprStmt {
  return { kind: "expr", expr, labels: [], pos: at };
}

function noArgs(at: N.Position): N.Arguments {
  return { named: [], positional: [], pos: at };
}

/** Java `ast(node, ctx)` on an existing node: moves its start. */
function at_<T extends { pos: N.Position }>(node: T, at: N.Position): T {
  node.pos = at;
  return node;
}

function isConstMethodName(expr: N.Expr): boolean {
  return expr.kind === "variable" || (expr.kind === "constant" && typeof expr.value === "string");
}

function isEmitExpression(stmt: N.Stmt): boolean {
  if (stmt.kind !== "expr") return false;
  return stmt.expr.kind !== "variable";
}

function isEscapable(text: string, i: number): boolean {
  const c = text[i]!;
  if (c === "u") return /^[0-9a-fA-F]{4}/.test(text.slice(i + 1, i + 5));
  return ESCAPABLE_CHARS.includes(c) || (c >= "0" && c <= "7");
}

/** Port of `gstringPath`: `$a.b.c` inside a GString. */
function gstringPath(ctx: ParserRuleContext): N.Expr {
  const names = ctx.getText().split(".");
  const line = ctx.start!.line;
  let column = ctx.start!.column + 1;
  const varName = names[0]!.slice(1);
  column += 1;
  let result: N.Expr = variable(varName, null, { line, column });
  column += varName.length;
  for (const name of names.slice(1)) {
    column += 1;
    const property = constant(name, { line, column });
    column += name.length;
    result = { kind: "property", object: result, property, safe: false, spread: false, parens: 0, pos: result.pos };
  }
  return result;
}

/** Text of a string literal without quotes, escapes replaced (Groovy StringUtils). */
export function stringLiteral(text: string): string {
  let body = text;
  let slashy = false;
  if (text.startsWith("'''") || text.startsWith('"""')) body = text.replace(/\r/g, "").slice(3, -3);
  else if (text.startsWith("'") || text.startsWith('"')) body = text.slice(1, -1);
  else if (text.startsWith("/")) {
    slashy = true;
    body = text.replace(/\r/g, "").slice(1, -1);
  }
  return slashy ? body.replace(/\\\//g, "/") : replaceEscapes(body);
}

function replaceEscapes(text: string): string {
  return text.replace(/\\(u[0-9a-fA-F]{4}|[0-7]{1,3}|\r?\n|.)/g, (_m, e: string) => {
    if (e.startsWith("u")) return String.fromCharCode(parseInt(e.slice(1), 16));
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8));
    if (e === "\n" || e === "\r\n") return "";
    const map: Record<string, string> = { b: "\b", t: "\t", n: "\n", f: "\f", r: "\r", s: " ", "\\": "\\", "'": "'", '"': '"', $: "$" };
    return map[e] ?? e;
  });
}

function parseInteger(text: string): number {
  const clean = text.replace(/_/g, "").replace(/[lLiIgG]$/, "");
  if (/^0[xX]/.test(clean)) return parseInt(clean.slice(2), 16);
  if (/^0[bB]/.test(clean)) return parseInt(clean.slice(2), 2);
  if (/^0[0-7]+$/.test(clean)) return parseInt(clean.slice(1), 8);
  return Number(clean);
}

function parseDecimal(text: string): number {
  return Number(text.replace(/_/g, "").replace(/[fFdDgG]$/, ""));
}

