/**
 * Name checks on the AST: undefined variables and functions, duplicate
 * declarations, unused variables, deprecated forms.
 *
 * Port of `VariableScopeVisitor`, `VariableScopeChecker` and the
 * `DynamicVariablesVisitor` of `ScriptResolveVisitor` (nf-lang, Nextflow
 * 26.10.7, Apache-2.0), for untyped scripts. Built-in names come from
 * `dsl.generated.ts`, extracted from Nextflow's DSL interfaces.
 *
 * Known gap: Nextflow tries every unresolved name as a class of the JDK and
 * Groovy default packages (`java.lang`, `java.util`, ...). The simulator
 * cannot list those classes, so it does not report an unknown name that
 * starts with an uppercase letter, nor the head of a dotted name that
 * contains one (`java.util.UUID`). It never reports a name Nextflow accepts.
 */
import type { Diagnostic } from "../parser/parse.js";
import type * as N from "../ast/nodes.js";
import { DSL_SCOPES } from "./dsl.generated.js";

export interface CheckOutput {
  errors: Diagnostic[];
  warnings: Diagnostic[];
  /**
   * Port of `CallArityVisitor`: wrong number of arguments in calls to the
   * script's processes and workflows. Nextflow runs it only when there is no
   * other error, so the caller decides.
   */
  checkCallArity(): Diagnostic[];
}

type MethodKind = "process" | "workflow" | "function" | "operator" | "include";

interface Method {
  name: string;
  kind: MethodKind;
  pos: N.Position;
  /** Number of parameters of a process (input declarations) or workflow (takes). */
  params?: number;
}

/** A class scope: a DSL interface, plus the methods Nextflow adds to it. */
interface ClassScope {
  dsl: string;
  methods: Method[];
}

interface Variable {
  name: string;
  pos: N.Position;
  /** "parameter" warns "Parameter was not used", "local" warns "Variable was declared but not used". */
  kind: "local" | "parameter" | "implicitIt" | "constant" | "dataflow" | "include";
  /** For DSL constants: the interface that declares it. */
  dsl?: string;
}

class Scope {
  readonly parent: Scope | null;
  readonly classScope: ClassScope | null;
  readonly declared = new Map<string, Variable>();
  readonly referencedLocal = new Map<string, Variable>();
  readonly referencedClass = new Map<string, Variable>();

  constructor(parent: Scope | null, classScope: ClassScope | null) {
    this.parent = parent;
    this.classScope = classScope;
  }
}

const KEYWORDS = ["case", "for", "switch", "while"];
const WARN_GLOBALS = ["baseDir", "launchDir", "projectDir", "workDir"];

/** Types Nextflow resolves by simple name (STANDARD_TYPES, DEFAULT_SCRIPT_IMPORTS, primitives). */
const KNOWN_TYPES = [
  "Bag", "Boolean", "Float", "Integer", "List", "Map", "Path", "Record", "Set", "String", "Tuple",
  "Channel", "Duration", "MemoryUnit", "Value", "VersionNumber",
  "boolean", "byte", "char", "short", "int", "long", "float", "double", "void",
];

export function checkScopes(script: N.ScriptNode): CheckOutput {
  const checker = new ScopeChecker(script);
  checker.declare();
  checker.visit();
  return { errors: checker.errors, warnings: checker.warnings, checkCallArity: () => checker.callArity() };
}

type Definition = N.ProcessNode | N.WorkflowNode | N.FunctionNode | N.OutputBlockNode | null;

class ScopeChecker {
  readonly errors: Diagnostic[] = [];
  readonly warnings: Diagnostic[] = [];

  private readonly script: N.ScriptNode;
  private readonly root: ClassScope = { dsl: "ScriptDsl", methods: [] };
  private current: Scope = new Scope(null, this.root);
  private readonly includes = new Map<string, N.IncludeEntry>();
  private readonly unused = new Set<Variable>();
  /** Variable expressions left unresolved, reported after class-name resolution. */
  private readonly dynamic: { node: N.VariableExpr; qualifiedHead: boolean }[] = [];
  private readonly blockScopes = new Map<N.BlockStmt, Scope>();
  /** Calls resolved to one of the script's processes or workflows (METHOD_TARGET). */
  private readonly dataflowCalls: { node: N.MethodCallExpr; target: Method }[] = [];
  private readonly types: Set<string>;

  private definition: Definition = null;
  private definitionScope: Scope | null = null;
  private closure: N.ClosureExpr | null = null;
  private closureScope: Scope | null = null;
  private inOperatorCall = false;
  /** Set while visiting the object of a dotted name that may be a qualified class name. */
  private qualifiedHead = false;

  constructor(script: N.ScriptNode) {
    this.script = script;
    this.types = new Set(script.opaque.filter((o) => o.what === "record" || o.what === "enum").map((o) => o.name!));
  }

  private error(message: string, at: N.Position): void {
    this.errors.push({ severity: "error", line: at.line, column: at.column, message });
  }

  private warning(message: string, at: N.Position): void {
    this.warnings.push({ severity: "warn", line: at.line, column: at.column, message });
  }

  // -- declarations ---------------------------------------------------------------

  declare(): void {
    for (const include of this.script.includes) {
      for (const entry of include.entries) {
        const name = entry.alias ?? entry.name;
        if (this.includes.has(name)) this.error(`\`${name}\` is already included`, include.pos);
        this.includes.set(name, entry);
      }
    }
    for (const w of this.script.workflows) {
      if (!w.entry && w.name !== null) this.declareMethod({ name: w.name, kind: "workflow", pos: w.pos, params: w.takes.length });
    }
    for (const p of this.script.processes) this.declareMethod({ name: p.name, kind: "process", pos: p.pos, params: p.inputs.length });
    for (const f of this.script.functions) this.declareMethod({ name: f.name, kind: "function", pos: f.pos });
    const types = this.script.opaque.filter((o) => (o.what === "record" || o.what === "enum") && o.name !== null);
    types.forEach((second, i) => {
      if (this.includes.has(second.name!)) this.error(`\`${second.name}\` is already included`, second.pos);
      for (const first of types.slice(0, i)) {
        if (first.name === second.name) this.error(`\`${second.name}\` is already declared`, second.pos);
      }
    });
  }

  private declareMethod(method: Method): void {
    if (this.includes.has(method.name)) this.error(`\`${method.name}\` is already included`, method.pos);
    const other = this.root.methods.find((m) => m.name === method.name && (method.kind !== "function" || m.kind !== "function"));
    if (other !== undefined) {
      const second = method.pos.line < other.pos.line ? other : method;
      this.error(`\`${method.name}\` is already declared`, second.pos);
      return;
    }
    this.root.methods.push(method);
  }

  visit(): void {
    if (this.script.params !== null) this.visitParams(this.script.params);
    for (const w of this.script.workflows) this.visitWorkflow(w);
    for (const p of this.script.processes) this.visitProcess(p);
    for (const f of this.script.functions) this.visitFunction(f);
    if (this.script.outputs !== null) this.visitOutputs(this.script.outputs);

    for (const v of this.unused) {
      if (v.name.startsWith("_")) continue;
      this.warning(v.kind === "parameter" ? "Parameter was not used -- prefix with `_` to suppress warning" : "Variable was declared but not used", v.pos);
    }
    for (const { node, qualifiedHead } of this.dynamic) {
      if (this.isClassName(node.name) || qualifiedHead) continue;
      this.error(`\`${node.name}\` is not defined`, node.pos);
    }
  }

  callArity(): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const { node, target } of this.dataflowCalls) {
      const received = node.args.positional.length + (node.args.named.length > 0 ? 1 : 0);
      if (received !== target.params) {
        out.push({ severity: "error", ...node.pos, message: `Incorrect number of call arguments, expected ${target.params} but received ${received}` });
      }
    }
    return out;
  }

  private isClassName(name: string): boolean {
    return KNOWN_TYPES.includes(name) || this.types.has(name) || /^[A-Z]/.test(name);
  }

  private visitParams(node: N.ParamsBlockNode): void {
    const seen = new Set<string>();
    for (const param of node.params) {
      if (seen.has(param.name)) this.error(`Parameter \`${param.name}\` is already declared`, param.pos);
      else seen.add(param.name);
      if (param.defaultValue !== null) this.expr(param.defaultValue);
    }
  }

  private visitWorkflow(node: N.WorkflowNode): void {
    const classScope: ClassScope = {
      dsl: node.entry ? "EntryWorkflowDsl" : "WorkflowDsl",
      methods: DSL_SCOPES["WorkflowDslV1"]!.operators.map((name) => ({ name, kind: "operator" as const, pos: node.pos })),
    };
    this.push(classScope);
    this.enterDefinition(node);
    for (const take of node.takes) this.declareVariable({ name: take.name, pos: take.pos, kind: "parameter" });

    this.stmt(node.main);
    if (node.main.kind === "block") {
      const mainScope = this.blockScopes.get(node.main);
      if (mainScope !== undefined) for (const [name, v] of mainScope.declared) this.current.declared.set(name, v);
    }
    this.visitTypedOutputs(node.emits, "Workflow emit");
    this.visitTypedOutputs(node.publishers, "Workflow output");
    if (node.onComplete !== null) this.stmt(node.onComplete);
    if (node.onError !== null) this.stmt(node.onError);

    this.leaveDefinition();
    this.pop();
  }

  private visitTypedOutputs(outputs: N.Stmt[], label: string): void {
    const declared = new Set<string>();
    for (const stmt of outputs) {
      let target: N.VariableExpr | null = null;
      if (stmt.kind === "expr" && stmt.expr.kind === "variable") {
        this.expr(stmt.expr);
        target = stmt.expr;
      } else if (stmt.kind === "assignment" && stmt.target.kind === "variable") {
        this.expr(stmt.source);
        target = stmt.target;
      } else if (stmt.kind === "expr") {
        this.expr(stmt.expr);
      }
      if (target !== null) {
        if (declared.has(target.name)) this.error(`${label} \`${target.name}\` is already declared`, target.pos);
        else declared.add(target.name);
      }
    }
  }

  private visitProcess(node: N.ProcessNode): void {
    this.push({ dsl: "ProcessDsl", methods: [] });
    this.enterDefinition(node);

    this.declareProcessInputs(node.inputs);
    this.withDsl("ProcessDsl.InputDslV1", () => this.visitDirectives(node.inputs, "process input qualifier"));
    if (node.when !== null) this.expr(node.when);
    this.stmt(node.exec);
    if (node.stub !== null) this.stmt(node.stub);
    this.withDsl("ProcessDsl.DirectiveDsl", () => this.visitDirectives(node.directives, "process directive"));
    this.withDsl("ProcessDsl.OutputDslV1", () => this.visitDirectives(node.outputs, "process output qualifier"));

    this.leaveDefinition();
    this.pop();
  }

  private declareProcessInputs(inputs: N.Stmt[]): void {
    const declareInput = (call: N.MethodCallExpr) => {
      if (!["val", "file", "path"].includes(methodName(call) ?? "")) return;
      const last = call.args.positional.at(-1);
      if (last?.kind === "variable") this.declareVariable({ name: last.name, pos: last.pos, kind: "local" });
    };
    for (const stmt of inputs) {
      const call = asCall(stmt);
      if (call === null) continue;
      const name = methodName(call);
      if (name === "tuple") {
        for (const arg of call.args.positional) if (arg.kind === "call") declareInput(arg);
      } else if (name === "each") {
        const args = allArgs(call);
        if (args.length !== 1) continue;
        const first = args[0]!;
        if (first.kind === "call") declareInput(first);
        else if (first.kind === "variable") this.declareVariable({ name: first.name, pos: first.pos, kind: "local" });
      } else {
        declareInput(call);
      }
    }
  }

  private visitDirectives(statements: N.Stmt[], label: string, checkSyntax = false): void {
    for (const stmt of statements) {
      const call = this.checkDirective(stmt, label, checkSyntax);
      if (call !== null) this.callChildren(call);
    }
  }

  private checkDirective(stmt: N.Stmt, label: string, checkSyntax: boolean): N.MethodCallExpr | null {
    const call = asCall(stmt);
    if (call === null) {
      if (checkSyntax) this.error(`Invalid ${label}`, stmt.pos);
      return null;
    }
    const name = methodName(call);
    if (name === null || this.findFunction(name, true) === null) this.error(`Unrecognized ${label} \`${name}\``, stmt.pos);
    return call;
  }

  private visitFunction(node: N.FunctionNode): void {
    this.push(null);
    this.enterDefinition(node);
    for (const param of node.params) {
      if (param.defaultValue !== null) this.expr(param.defaultValue);
      this.declareVariable({ name: param.name, pos: param.pos, kind: "parameter" });
    }
    this.stmt(node.body);
    this.leaveDefinition();
    this.pop();
  }

  private visitOutputs(node: N.OutputBlockNode): void {
    this.push({ dsl: "OutputDsl", methods: [] });
    for (const output of node.outputs) {
      for (const stmt of output.body.statements) {
        const call = this.checkDirective(stmt, "output directive", true);
        if (call === null) continue;
        const closure = methodName(call) === "index" ? dslBlock(call) : null;
        if (closure !== null) {
          this.withDsl("OutputDsl.IndexDsl", () => this.visitDirectives(closure.body.statements, "output index directive", true));
          continue;
        }
        this.callChildren(call);
      }
    }
    this.pop();
  }

  // -- statements -----------------------------------------------------------------

  private stmt(node: N.Stmt): void {
    switch (node.kind) {
      case "block": {
        if (node.scoped) this.push(null);
        for (const s of node.statements) this.stmt(s);
        if (node.scoped) {
          this.blockScopes.set(node, this.current);
          this.pop();
        }
        return;
      }
      case "expr":
        return this.expr(node.expr);
      case "declaration": {
        if (node.init !== null) this.expr(node.init);
        for (const target of node.targets) this.declareVariable({ name: target.name, pos: target.pos, kind: "local" });
        return;
      }
      case "assignment": {
        this.expr(node.source);
        if (!this.checkImplicitDeclaration(node.target)) {
          this.visitMutatedVariable(node.target);
          this.expr(node.target);
        }
        return;
      }
      case "if":
        this.expr(node.condition);
        this.stmt(node.then);
        if (node.otherwise !== null) this.stmt(node.otherwise);
        return;
      case "return":
        if (this.definition?.kind === "workflow" && this.closure === null) {
          this.error("Return statement cannot be used in a workflow body -- use `exit()` instead", node.pos);
        }
        if (node.expr !== null) this.expr(node.expr);
        return;
      case "throw":
        return this.expr(node.expr);
      case "assert":
        this.expr(node.condition);
        if (node.message !== null) this.expr(node.message);
        return;
      case "try":
        this.stmt(node.body);
        for (const c of node.catches) {
          this.push(null);
          this.declareVariable({ name: c.param.name, pos: c.param.pos, kind: "parameter" });
          this.stmt(c.body);
          this.pop();
        }
        return;
      case "empty":
        return;
    }
  }

  /** In processes and workflows, `x = value` declares `x` when it does not exist. */
  private checkImplicitDeclaration(target: N.Expr): boolean {
    if (target.kind === "tuple") {
      let result = false;
      for (const item of target.items) result = this.declareAssignedVariable(item) || result;
      return result;
    }
    if (target.kind === "variable") return this.declareAssignedVariable(target);
    return false;
  }

  private declareAssignedVariable(node: N.VariableExpr): boolean {
    const variable = this.findVariable(node.name);
    if (variable !== null) {
      if (variable.kind === "constant") this.error("Built-in constant or namespace cannot be re-assigned", node.pos);
      return false;
    }
    if (this.definition?.kind === "process" || this.definition?.kind === "workflow") {
      if (this.closure !== null) this.error("Variables in a closure should be declared with `def`", node.pos);
      const saved = this.current;
      this.current = this.definitionScope!;
      this.declareVariable({ name: node.name, pos: node.pos, kind: "local" });
      this.current = saved;
      return true;
    }
    this.error(`\`${node.name}\` was assigned but not declared`, node.pos);
    return true;
  }

  private visitMutatedVariable(target: N.Expr): void {
    let node = target;
    while (node.kind === "property" || node.kind === "index") node = node.object;
    if (node.kind !== "variable") return;
    const variable = this.findVariable(node.name);
    if (variable?.kind === "constant") {
      if (variable.name === "params") this.warning("Params should be declared at the top-level (i.e. outside the workflow)", node.pos);
    } else if (variable !== null && this.definition?.kind === "workflow" && this.closure !== null && this.closureScope !== null) {
      const scope = this.closureScope;
      if (this.inOperatorCall && scope.referencedLocal.has(variable.name) && !scope.declared.has(variable.name)) {
        this.warning("Mutating an external variable in an operator closure can lead to a race condition", node.pos);
      }
    }
  }

  // -- expressions --------------------------------------------------------------------

  private expr(node: N.Expr): void {
    switch (node.kind) {
      case "variable":
        return this.visitVariable(node);
      case "constant":
        return;
      case "gstring":
        for (const v of node.values) this.expr(v);
        return;
      case "property": {
        const saved = this.qualifiedHead;
        this.qualifiedHead = saved || mayBeQualifiedClassName(node);
        this.expr(node.object);
        this.qualifiedHead = saved;
        this.expr(node.property);
        return;
      }
      case "call":
        return this.visitCall(node);
      case "index":
        this.expr(node.object);
        this.expr(node.index);
        return;
      case "binary":
        this.expr(node.left);
        this.expr(node.right);
        return;
      case "unary":
        return this.expr(node.operand);
      case "ternary":
        this.expr(node.condition);
        this.expr(node.then);
        this.expr(node.otherwise);
        return;
      case "elvis":
        this.expr(node.value);
        this.expr(node.otherwise);
        return;
      case "range":
        this.expr(node.from);
        this.expr(node.to);
        return;
      case "cast":
      case "instanceof":
        return this.expr(node.expr);
      case "closure":
        return this.visitClosure(node);
      case "list":
        for (const item of node.items) this.expr(item);
        return;
      case "mapEntry":
        return this.visitMapEntry(node);
      case "map":
        for (const e of node.entries) this.visitMapEntry(e);
        return;
      case "new":
        return this.args(node.args);
      case "tuple":
        for (const item of node.items) this.expr(item);
        return;
    }
  }

  private visitMapEntry(node: N.MapEntryExpr): void {
    // Output qualifiers: `emit: name` and `topic: name` are labels, not references.
    if (this.current.classScope?.dsl === "ProcessDsl.OutputDslV1" && node.key.kind === "constant" && ["emit", "topic"].includes(String(node.key.value))) {
      return;
    }
    this.expr(node.key);
    this.expr(node.value);
  }

  private args(args: N.Arguments): void {
    if (args.named.length > 0) for (const e of args.named) this.visitMapEntry(e);
    for (const a of args.positional) this.expr(a);
  }

  private visitCall(node: N.MethodCallExpr): void {
    const target = this.checkSetAssignment(node);
    if (target !== null) {
      if (node.object !== null) this.expr(node.object);
      this.declareAssignedVariable(target);
      return;
    }
    if (node.object?.kind === "variable" && node.object.name === "Channel") {
      this.warning("The use of `Channel` to access channel factories is deprecated -- use `channel` instead", node.object.pos);
    }
    const method = this.checkMethodCall(node);
    const saved = this.inOperatorCall;
    this.inOperatorCall = method?.kind === "operator";
    this.callChildren(node);
    this.inOperatorCall = saved;
  }

  /** ScriptVisitorSupport.visitMethodCallExpression: object, method, arguments. */
  private callChildren(node: N.MethodCallExpr): void {
    if (node.object !== null) this.expr(node.object);
    this.expr(node.method);
    this.args(node.args);
  }

  /** `set` and `tap` with a single name in their closure declare that name. */
  private checkSetAssignment(node: N.MethodCallExpr): N.VariableExpr | null {
    if (this.definition?.kind !== "workflow") return null;
    const name = methodName(node);
    if (name !== "set" && name !== "tap") return null;
    const closure = dslBlock(node);
    if (closure === null || closure.body.statements.length !== 1) return null;
    const stmt = closure.body.statements[0]!;
    return stmt.kind === "expr" && stmt.expr.kind === "variable" ? stmt.expr : null;
  }

  private checkMethodCall(node: N.MethodCallExpr): Method | null {
    if (node.object !== null) return null;
    const name = methodName(node);
    if (name === null) return null;
    const method = this.findFunction(name, false);
    if (method === null) {
      if (!KEYWORDS.includes(name)) this.error(`\`${name}\` is not defined`, node.method.pos);
      return null;
    }
    if (method.params !== undefined) this.dataflowCalls.push({ node, target: method });
    if (method.kind === "process" || method.kind === "workflow" || method.kind === "operator") {
      const type = method.kind === "process" ? "Processes" : method.kind === "workflow" ? "Workflows" : "Operators";
      if (this.definition?.kind !== "workflow") this.error(`${type} can only be called from a workflow`, node.pos);
      else if (this.closure !== null) this.error(`${type} cannot be called from within a closure`, node.pos);
    }
    return method;
  }

  private visitClosure(node: N.ClosureExpr): void {
    const savedClosure = this.closure;
    const savedScope = this.closureScope;
    this.closure = node;
    this.push(null);
    this.closureScope = this.current;
    if (node.params.length > 0) {
      for (const param of node.params) {
        this.declareVariable({ name: param.name, pos: param.pos, kind: "parameter" });
        if (param.defaultValue !== null) this.expr(param.defaultValue);
      }
    } else {
      this.current.declared.set("it", { name: "it", pos: node.pos, kind: "implicitIt" });
    }
    this.stmt(node.body);
    this.pop();
    this.closure = savedClosure;
    this.closureScope = savedScope;
  }

  private visitVariable(node: N.VariableExpr): void {
    const variable = this.findVariable(node.name);
    if (variable === null) {
      if (node.name === "args" || node.name === "params") return;
      if (this.isStdinStdout(node.name)) return;
      this.dynamic.push({ node, qualifiedHead: this.qualifiedHead });
      return;
    }
    if (variable.kind === "implicitIt") {
      this.warning("Implicit closure parameter is deprecated, declare an explicit parameter instead", node.pos);
    }
    if (this.definition?.kind === "process" && variable.kind === "constant" && variable.dsl === "ScriptDsl" && WARN_GLOBALS.includes(variable.name)) {
      this.warning(`The use of \`${variable.name}\` in a process is discouraged -- input files should be provided as process inputs`, node.pos);
    }
  }

  private isStdinStdout(name: string): boolean {
    const dsl = this.current.classScope?.dsl;
    return (name === "stdin" && dsl === "ProcessDsl.InputDslV1") || (name === "stdout" && dsl === "ProcessDsl.OutputDslV1");
  }

  // -- scopes (VariableScopeChecker) -------------------------------------------------------

  private push(classScope: ClassScope | null): void {
    this.current = new Scope(this.current, classScope);
  }

  private pop(): void {
    this.current = this.current.parent!;
  }

  private withDsl(dsl: string, body: () => void): void {
    this.push({ dsl, methods: [] });
    body();
    this.pop();
  }

  private enterDefinition(node: Definition): void {
    this.definition = node;
    this.definitionScope = this.current;
  }

  private leaveDefinition(): void {
    this.definition = null;
    this.definitionScope = null;
  }

  private declareVariable(variable: Variable): void {
    for (let scope: Scope | null = this.current; scope !== null; scope = scope.parent) {
      if (scope.declared.has(variable.name)) {
        this.error(`\`${variable.name}\` is already declared`, variable.pos);
        break;
      }
    }
    this.current.declared.set(variable.name, variable);
    this.unused.add(variable);
  }

  private findVariable(name: string): Variable | null {
    let variable: Variable | null = null;
    let isClassVariable = false;
    let scope: Scope | null = this.current;
    for (; scope !== null; scope = scope.parent) {
      variable = scope.declared.get(name) ?? scope.referencedLocal.get(name) ?? null;
      if (variable !== null) break;
      variable = scope.referencedClass.get(name) ?? this.findDslVariable(scope.classScope, name);
      if (variable !== null) {
        isClassVariable = true;
        break;
      }
    }
    if (variable === null) return null;
    for (let s: Scope | null = this.current; s !== null; s = s.parent) {
      (isClassVariable ? s.referencedClass : s.referencedLocal).set(name, variable);
      if (s === scope) break;
    }
    this.unused.delete(variable);
    return variable;
  }

  private findDslVariable(classScope: ClassScope | null, name: string): Variable | null {
    if (classScope === null) return null;
    const method = classScope.methods.find((m) => m.name === name && (m.kind === "process" || m.kind === "workflow" || m.kind === "operator"));
    if (method !== undefined) return { name, pos: method.pos, kind: "dataflow" };
    for (const dsl of dslHierarchy(classScope.dsl)) {
      const table = DSL_SCOPES[dsl]!;
      if (table.operators.includes(name)) return { name, pos: { line: -1, column: -1 }, kind: "dataflow" };
      if (table.constants.includes(name)) return { name, pos: { line: -1, column: -1 }, kind: "constant", dsl };
    }
    const isWorkflowScope = classScope.dsl === "WorkflowDsl" || classScope.dsl === "EntryWorkflowDsl";
    const include = this.includes.get(name);
    if (isWorkflowScope && include !== undefined) return { name, pos: include.pos, kind: "include" };
    return null;
  }

  private findFunction(name: string, directive: boolean): Method | null {
    for (let scope: Scope | null = this.current; scope !== null; scope = scope.parent) {
      const classScope = scope.classScope;
      if (classScope !== null) {
        const added = classScope.methods.find((m) => m.name === name);
        if (added !== undefined) return added;
        for (const [i, dsl] of dslHierarchy(classScope.dsl).entries()) {
          if (DSL_SCOPES[dsl]!.functions.includes(name)) {
            return { name, kind: DSL_SCOPES[dsl]!.operators.includes(name) ? "operator" : "function", pos: { line: -1, column: -1 } };
          }
          // Directives can only come from the immediate DSL scope.
          if (directive && scope === this.current && i === 0) return null;
        }
      }
    }
    const include = this.includes.get(name);
    return include === undefined ? null : { name, kind: "include", pos: include.pos };
  }
}

/** The DSL interface and its parents, breadth-first. */
function dslHierarchy(dsl: string): string[] {
  const out = [dsl];
  for (let i = 0; i < out.length; i++) {
    for (const parent of DSL_SCOPES[out[i]!]?.extends ?? []) if (!out.includes(parent)) out.push(parent);
  }
  return out;
}

function methodName(call: N.MethodCallExpr): string | null {
  return call.method.kind === "constant" && typeof call.method.value === "string" ? call.method.value : null;
}

function asCall(stmt: N.Stmt): N.MethodCallExpr | null {
  return stmt.kind === "expr" && stmt.expr.kind === "call" ? stmt.expr : null;
}

function allArgs(call: N.MethodCallExpr): N.Expr[] {
  return call.args.named.length > 0 ? [{ kind: "map", entries: call.args.named, parens: 0, pos: call.args.pos }, ...call.args.positional] : call.args.positional;
}

/** The closure of a call with a single closure argument (`set { x }`, `index { ... }`). */
function dslBlock(call: N.MethodCallExpr): N.ClosureExpr | null {
  const args = allArgs(call);
  return args.length === 1 && args[0]!.kind === "closure" ? args[0]! : null;
}

/** Port of `lookupClassName`: `a.b.C` may name a class, then `a` is not a variable. */
function mayBeQualifiedClassName(node: N.PropertyExpr): boolean {
  const names: string[] = [];
  let expr: N.Expr = node;
  while (expr.kind === "property") {
    if (expr.property.kind !== "constant" || typeof expr.property.value !== "string") return false;
    names.unshift(expr.property.value);
    expr = expr.object;
  }
  if (expr.kind !== "variable") return false;
  return /^[A-Z]/.test(names.at(-1) ?? "");
}
