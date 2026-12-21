/**
 * Tree-walking interpreter for the entry workflow of a script.
 *
 * Running the workflow body wires the dataflow network (channels and
 * operators); the network runs afterwards (`dataflow.ts`). Only constructions
 * checked against the real Nextflow (conformance/cases/) are evaluated; any
 * other one raises `UnsupportedFeature`.
 */
import type * as N from "../ast/nodes.js";
import { Channel, ChannelOut, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NOT_HANDLED, listMethod, listMinus, listPlus } from "./list-methods.js";
import { add, bitwise, compareNum, divide, isNum, multiply, negate, numberMethod, parseDecimalLiteral, power, remainder, subtract } from "./numbers.js";
import { tap } from "./operators-more.js";
import { checkMissingMethod } from "./missing-methods.js";
import { printfText } from "./printf.js";
import { TypeToken, instanceOf, isTypeName } from "./types.js";
import { branch, channelFactory, channelOperator, type BranchChoice, type Named, type OperatorContext, multiMap } from "./operators.js";
import { Matcher, Pattern, fullMatch } from "./regex.js";
import {
  Closure,
  equals,
  Decimal,
  Bag,
  format,
  integer,
  isMap,
  JsonSlurper,
  memberEquals,
  NfPath,
  parseJson,
  MapEntry,
  ErrorValue,
  Range,
  RuntimeObject,
  makeRange,
  truth,
  typeName,
  type GMap,
  type MapKey,
  type Value,
} from "./values.js";
import { PathProcesses, type TaskExecutor, type ProducedFile, type TaskSchedule, type TaskDiagnostic } from "./path-process.js";
import type { VirtualFs } from "./vfs.js";
import { charAt, readLines, repeat, stringMethod } from "./string-methods.js";
import { castValue } from "./cast.js";
import { NfSet, setIntersect, setMinus, setPlus } from "./sets.js";
import { pathMethod, pathProperty, resolvePath } from "./paths.js";
import type { ConfigScope } from "../config/parse.js";
import { checkDeclared, legacyOverrides, typedOverride, type LaunchParams } from "./launch-params.js";
import { MemoryUnit, memoryBinary, zeroMemoryComparison, memoryGetter, memoryMethod, memorySuffix } from "./memory.js";
import { Duration, durationBinary, zeroDurationComparison, durationGetter, durationMethod, durationSuffix } from "./duration.js";
import { AssertionFailed, catches, exceptionOf } from "./exceptions.js";
import { indexRange } from "./ranges.js";

class Scope {
  private readonly vars = new Map<string, Value>();

  constructor(private readonly parent: Scope | null) {}

  declare(name: string, value: Value): void {
    nameChannel(name, value);
    this.vars.set(name, value);
  }

  has(name: string): boolean {
    return this.vars.has(name) || (this.parent?.has(name) ?? false);
  }

  get(name: string): Value | undefined {
    return this.vars.has(name) ? this.vars.get(name) : this.parent?.get(name);
  }

  /** Assigns an existing variable; false when it does not exist. */
  set(name: string, value: Value): boolean {
    if (this.vars.has(name)) {
      nameChannel(name, value);
      this.vars.set(name, value);
      return true;
    }
    return this.parent?.set(name, value) ?? false;
  }
}

/** A channel takes the name of the first variable it is given to (trace edge names). */
function nameChannel(name: string, value: Value): void {
  if (value instanceof Channel && value.name === null) value.name = name;
}

/** The `channel` namespace. */
class ChannelNamespace extends RuntimeObject {
  describe(): string {
    return "channel namespace";
  }
}

/** The `emit:` of a workflow with a single unnamed expression: no name can reach it. */
const EMIT_UNNAMED = " ";

/** A named workflow as a value: `w.out` is the outputs of its last call. */
class WorkflowRef extends RuntimeObject {
  constructor(
    readonly node: N.WorkflowNode,
    private readonly calls: () => ReadonlyMap<string, ChannelOut>,
  ) {
    super();
  }

  /** The outputs of the last call made by the workflow that is running: a workflow sees only its own calls. */
  get out(): ChannelOut | null {
    return this.calls().get(this.node.name!) ?? null;
  }

  describe(): string {
    return "WorkflowDef";
  }
}

/** A channel, or the only channel of a ChannelOut. */
function asChannel(value: Value): Channel | null {
  if (value instanceof Channel) return value;
  if (value instanceof ChannelOut) return value.sole;
  return null;
}

class ReturnSignal {
  constructor(readonly value: Value) {}
}

export interface InterpreterHost {
  network: Network;
  fs: VirtualFs;
  taskExecutor?: TaskExecutor;
  produced?: ProducedFile[];
  schedules?: TaskSchedule[];
  taskDiagnostics?: TaskDiagnostic[];
  /** Parameters from the configuration and the launch line. */
  launchParams?: LaunchParams;
  /** The resolved `nextflow.config` (base and selected profiles). */
  config?: ConfigScope;
  /** Prints a line on the standard output (`println`). */
  println: (text: string) => void;
  /** Prints text with no end of line (`print`, `printf`). */
  print: (text: string) => void;
  /** Prints a line produced by `view`; returns its exact range in the standard output. */
  view: (text: string) => { stdout: number; count: number };
}

export class Interpreter {
  private readonly ops: OperatorContext;
  private readonly processes: PathProcesses | null;
  private readonly params: GMap = new Map();
  private readonly workflows = new Map<string, WorkflowRef>();
  private depth = 0;
  /** The `w.out` of the workflow whose body is running, by workflow name. */
  private outs = new Map<string, ChannelOut>();
  private readonly channelNamespace = new ChannelNamespace();
  /** Top-level functions of the script (`def f(x) { ... }`), by name. */
  private readonly functions = new Map<string, N.FunctionNode>();

  constructor(private readonly host: InterpreterHost) {
    this.processes = host.taskExecutor === undefined ? null : new PathProcesses(host.network,host.fs,host.taskExecutor,host.produced ?? [],host.schedules ?? [],host.taskDiagnostics ?? [],() => this.host.config ?? null,(closure, variables) => this.evalDirective(closure, variables));
    this.ops = {
      network: host.network,
      fs: host.fs,
      view: host.view,
      call: (closure, args) => this.callClosure(closure, args),
    };
  }

  /** Runs the entry workflow body: wires the network. */
  runWorkflow(script: N.ScriptNode): void {
    refuseDeclarations(script, this.processes !== null);
    if (this.processes !== null) for (const p of script.processes) this.processes.add(p);
    for (const fn of script.functions) {
      if (this.functions.has(fn.name)) throw new UnsupportedFeature(`Two functions named \`${fn.name}\``, fn.pos);
      // Types are not checked at run time in the strict syntax (probed: `int n = 3.7` keeps 3.7, `g("a")` runs on a String): they are read and ignored.
      const firstDefault = fn.params.findIndex((p) => p.defaultValue !== null);
      if (firstDefault >= 0 && fn.params.slice(firstDefault).some((p) => p.defaultValue === null)) {
        throw new UnsupportedFeature("A function whose default values are not the last parameters", fn.pos);
      }
      this.functions.set(fn.name, fn);
    }
    for (const wf of script.workflows) {
      if (wf.entry) continue;
      if (this.functions.has(wf.name!) || this.workflows.has(wf.name!)) throw new UnsupportedFeature(`Two workflows or functions named \`${wf.name}\``, wf.pos);
      this.workflows.set(wf.name!, new WorkflowRef(wf, () => this.outs));
    }
    this.declareParams(script);
    const entry = script.entry;
    if (entry === null) throw new UnsupportedFeature("A script without an entry workflow");
    if (entry.emits.length > 0 || entry.publishers.length > 0) throw new UnsupportedFeature("`publish:` in the entry workflow", entry.pos);
    if (entry.onComplete !== null || entry.onError !== null) throw new UnsupportedFeature("`onComplete:` and `onError:`", entry.pos);
    this.exec(entry.main, new Scope(null));
  }

  /**
   * `params`: the typed block of the strict syntax and the legacy
   * `params.x = value`, in order. A parameter without a value is an error,
   * except a Boolean (false) or a nullable one (null); conformance case params.
   */
  private declareParams(script: N.ScriptNode): void {
    const scope = new Scope(null);
    const outside = this.host.launchParams;
    const overrides = outside === undefined ? new Map<string, Value>() : legacyOverrides(outside);
    const declared = new Set<string>();
    const typed = (script.params?.params ?? []).length > 0;
    // Legacy: the values from outside are in place before the script's own assignments, which then do not apply.
    if (!typed) for (const [name, value] of overrides) this.params.set(name, value);
    for (const legacy of script.paramsV1) {
      const target = legacy.target;
      if (target.kind !== "property" || target.object.kind !== "variable" || target.object.name !== "params" || target.spread) {
        throw new UnsupportedFeature("A `params` assignment that is not `params.name = value`", legacy.pos);
      }
      const name = memberName(target.property);
      declared.add(name);
      if (!typed && overrides.has(name)) continue;
      this.params.set(name, this.eval(legacy.value, scope));
    }
    for (const param of script.params?.params ?? []) {
      const type = param.type;
      if (type === null || type.args.length > 0 || !["Integer", "String", "Boolean"].includes(type.name)) {
        throw new UnsupportedFeature(`The type of the parameter \`${param.name}\` (the simulator knows Integer, String and Boolean)`, param.pos);
      }
      declared.add(param.name);
      const outer = outside === undefined ? undefined : typedOverride(param.name, type.name as "Integer" | "String" | "Boolean", outside);
      if (outer !== undefined) {
        this.params.set(param.name, outer);
        continue;
      }
      let value: Value;
      if (param.defaultValue !== null) {
        value = this.eval(param.defaultValue, scope);
        const ok = type.name === "Integer" ? typeof value === "number" : type.name === "String" ? typeof value === "string" : typeof value === "boolean";
        if (!ok && !(value === null && type.nullable)) throw new UnsupportedFeature(`The default value of the parameter \`${param.name}\`, which is not a ${type.name}`, param.pos);
      } else if (type.nullable) {
        value = null;
      } else if (type.name === "Boolean") {
        value = false;
      } else {
        throw new ScriptError(`Parameter \`${param.name}\` is required but no value was provided`, param.pos);
      }
      this.params.set(param.name, value);
    }
    if (outside !== undefined && typed) checkDeclared(declared, outside);
  }

  /** A call to a named workflow: its `take:` channels are bound, `main:` runs, its `emit:` channels come back as a ChannelOut. */
  private callWorkflow(ref: WorkflowRef, args: Value[], at: N.Position): Value {
    const wf = ref.node;
    if (this.depth >= 20) throw new UnsupportedFeature("Workflows that call each other more than 20 levels deep", at);
    if (args.length !== wf.takes.length) {
      throw new ScriptError(`Incorrect number of call arguments, expected ${wf.takes.length} but received ${args.length}`, at);
    }
    const scope = new Scope(null);
    wf.takes.forEach((take, i) => {
      const channel = asChannel(args[i]!);
      if (channel === null) throw new UnsupportedFeature("A workflow called with something other than a channel", at);
      scope.declare(take.name, channel);
    });
    this.depth++;
    const callerOuts = this.outs;
    this.outs = new Map();
    let result: ChannelOut;
    try {
      if (wf.main.kind === "block") for (const stmt of wf.main.statements) this.exec(stmt, scope);
      else this.exec(wf.main, scope);
      const outs = new Map<string, Channel>();
      for (const emit of wf.emits) {
        let name = EMIT_UNNAMED;
        let source: N.Expr;
        if (emit.kind === "assignment" && emit.target.kind === "variable") {
          name = emit.target.name;
          source = emit.source;
        } else if (emit.kind === "expr") {
          source = emit.expr;
          if (source.kind === "variable") name = source.name;
        } else {
          throw new UnsupportedFeature("This form of `emit:`", emit.pos);
        }
        const channel = asChannel(this.eval(source, scope));
        if (channel === null) throw new UnsupportedFeature("An `emit:` that is not a channel", emit.pos);
        outs.set(name, channel);
      }
      result = new ChannelOut(outs, false);
    } finally {
      this.depth--;
      this.outs = callerOuts;
    }
    this.outs.set(wf.name!, result);
    return result;
  }

  // -- statements -----------------------------------------------------------------

  /** Executes a statement; returns its value as the last statement of a closure (Groovy's implicit return). */
  private exec(stmt: N.Stmt, scope: Scope): Value {
    switch (stmt.kind) {
      case "block": {
        const inner = stmt.scoped ? new Scope(scope) : scope;
        let last: Value = null;
        for (const s of stmt.statements) last = this.exec(s, inner);
        return last;
      }
      case "expr":
        if (stmt.labels.length > 0) throw new UnsupportedFeature("Statement labels", stmt.pos);
        return this.eval(stmt.expr, scope);
      case "declaration":
        return this.declare(stmt, scope);
      case "assignment":
        this.assign(stmt, scope);
        return null;
      case "if":
        if (truth(this.eval(stmt.condition, scope))) return this.exec(stmt.then, new Scope(scope));
        return stmt.otherwise === null ? null : this.exec(stmt.otherwise, new Scope(scope));
      case "return":
        throw new ReturnSignal(stmt.expr === null ? null : this.eval(stmt.expr, scope));
      case "empty":
        return null;
      case "throw":
        throw new UnsupportedFeature("`throw`", stmt.pos);
      case "assert": {
        if (truth(this.eval(stmt.condition, scope))) return null;
        // The real message is the source of the statement, then a drawing of the values; only the first line is kept.
        if (stmt.message !== null) {
          throw new UnsupportedFeature("A failed `assert` with a message (the real message ends with an internal form of the expression)", stmt.pos);
        }
        if (stmt.source === null || stmt.source.includes("\n")) throw new UnsupportedFeature("A failed `assert` over several lines", stmt.pos);
        throw new AssertionFailed(stmt.source, stmt.pos);
      }
      case "try":
        return this.tryCatch(stmt, scope);
    }
  }

  /** `try`/`catch`: the first `catch` that takes the error runs; an error the simulator refuses is never caught. */
  private tryCatch(stmt: N.TryCatchStmt, scope: Scope): Value {
    try {
      return this.exec(stmt.body, new Scope(scope));
    } catch (error) {
      if (!(error instanceof ScriptError)) throw error;
      const exception = exceptionOf(error);
      for (const clause of stmt.catches) {
        if (!catches(clause.param.type === null ? null : clause.param.type.name, exception, clause.pos)) continue;
        const inner = new Scope(scope);
        inner.declare(clause.param.name, new ErrorValue(error.message, exception));
        return this.exec(clause.body, inner);
      }
      throw error;
    }
  }

  private declare(stmt: N.DeclarationStmt, scope: Scope): Value {
    const value = stmt.init === null ? null : this.eval(stmt.init, scope);
    if (!stmt.multiple) {
      scope.declare(stmt.targets[0]!.name, value);
      return value;
    }
    const items = destructure(value, stmt.targets.length, stmt.pos);
    stmt.targets.forEach((t, i) => scope.declare(t.name, items[i]!));
    return value;
  }

  private assign(stmt: N.AssignmentStmt, scope: Scope): void {
    const target = stmt.target;
    const compound = ["+=", "-=", "*=", "/=", "%=", "**="].includes(stmt.op);
    if (compound && target.kind === "variable") {
      // `x += y` is `x = x + y` (conformance cases compound-assign and numbers).
      const sum: N.BinaryExpr = { kind: "binary", op: stmt.op.slice(0, -1), left: target, right: stmt.source, parens: 0, pos: stmt.pos };
      const value = this.binary(sum, scope);
      if (!scope.set(target.name, value)) throw new UnsupportedFeature(`The assignment operator \`${stmt.op}\` on an undeclared variable`, stmt.pos);
      return;
    }
    if (target.kind === "property" || target.kind === "index") {
      // `m.k = v`, `m[k] = v` and their compound forms: the object and the key are evaluated once (conformance case assign-members).
      if (!compound && stmt.op !== "=") throw new UnsupportedFeature(`The assignment operator \`${stmt.op}\``, stmt.pos);
      if (target.kind === "property" && (target.spread || target.safe)) throw new UnsupportedFeature("Assigning through `*.` or `?.`", stmt.pos);
      const object = this.eval(target.object, scope);
      const key = target.kind === "property" ? memberName(target.property) : this.eval(target.index, scope);
      let value: Value;
      if (compound) {
        const inner = new Scope(scope);
        inner.declare("$current", index(object, key, stmt.pos));
        const current: N.VariableExpr = { kind: "variable", name: "$current", type: null, parens: 0, pos: stmt.pos };
        value = this.binary({ kind: "binary", op: stmt.op.slice(0, -1), left: current, right: stmt.source, parens: 0, pos: stmt.pos }, inner);
      } else {
        value = this.eval(stmt.source, scope);
      }
      store(object, key, value, stmt.pos);
      return;
    }
    if (compound) throw new UnsupportedFeature(`The assignment operator \`${stmt.op}\` on a tuple`, stmt.pos);
    if (stmt.op !== "=") throw new UnsupportedFeature(`The assignment operator \`${stmt.op}\``, stmt.pos);
    const value = this.eval(stmt.source, scope);
    if (target.kind === "variable") {
      // In a workflow, `x = ...` without `def` declares x.
      if (!scope.set(target.name, value)) scope.declare(target.name, value);
      return;
    }
    if (target.kind === "tuple") {
      const items = destructure(value, target.items.length, stmt.pos);
      target.items.forEach((t, i) => {
        if (!scope.set(t.name, items[i]!)) scope.declare(t.name, items[i]!);
      });
      return;
    }
    throw new UnsupportedFeature("Assigning to this kind of target", stmt.pos);
  }

  // -- expressions ------------------------------------------------------------------

  private eval(expr: N.Expr, scope: Scope): Value {
    switch (expr.kind) {
      case "variable":
        return this.variable(expr, scope);
      case "constant":
        return constant(expr);
      case "gstring": {
        let text = expr.strings[0]!;
        expr.values.forEach((v, i) => {
          // A range in a GString is read as the list of its numbers (conformance case ranges).
          const value = this.eval(v, scope);
          text += format(value instanceof Range ? Array.from(value) : value) + (expr.strings[i + 1] ?? "");
        });
        return text;
      }
      case "property": {
        if (expr.spread) {
          // `list*.name` is `list.collect { it?.name }`; a map spreads over its entries (conformance case spread).
          const spread = this.eval(expr.object, scope);
          if (spread === null) return null;
          return spreadItems(spread, expr.pos).map((item) => (item === null ? null : property(item, memberName(expr.property), this.host.fs, expr.pos)));
        }
        const object = this.eval(expr.object, scope);
        if (object === null && expr.safe) return null;
        return property(object, memberName(expr.property), this.host.fs, expr.pos);
      }
      case "call":
        return this.call(expr, scope);
      case "index":
        return index(this.eval(expr.object, scope), this.eval(expr.index, scope), expr.pos);
      case "binary":
        return this.binary(expr, scope);
      case "unary": {
        const operand = this.eval(expr.operand, scope);
        if (expr.op === "!") return !truth(operand);
        if (expr.op === "-" && typeof operand === "number") return integer(-operand);
        if (expr.op === "-" && operand instanceof Decimal) return negate(operand);
        if (expr.op === "~" && typeof operand === "number") return ~operand;
        if (expr.op === "~" && typeof operand === "string") return new Pattern(operand);
        throw new UnsupportedFeature(`The unary operator \`${expr.op}\` on a ${typeName(operand)}`, expr.pos);
      }
      case "ternary":
        return truth(this.eval(expr.condition, scope)) ? this.eval(expr.then, scope) : this.eval(expr.otherwise, scope);
      case "elvis": {
        const value = this.eval(expr.value, scope);
        return truth(value) ? value : this.eval(expr.otherwise, scope);
      }
      case "closure":
        return this.closure(expr, scope);
      case "list":
        return expr.items.map((item) => this.eval(item, scope));
      case "map": {
        const map: GMap = new Map();
        for (const entry of expr.entries) map.set(mapKey(this.eval(entry.key, scope), entry.pos), this.eval(entry.value, scope));
        return map;
      }
      case "range": {
        const from = this.eval(expr.from, scope);
        const to = this.eval(expr.to, scope);
        if (typeof from !== "number" || typeof to !== "number") throw new UnsupportedFeature("A range of anything but integers", expr.pos);
        return makeRange(from, to, !expr.inclusive);
      }
      case "cast":
        return castValue(this.eval(expr.expr, scope), expr.type, expr.pos);
      case "instanceof": {
        const value = this.eval(expr.expr, scope);
        try {
          return instanceOf(value, expr.type.name) !== expr.negated;
        } catch (error) {
          throw located(error, expr.pos);
        }
      }
      case "new":
        // Only the JSON reader the levels give the player (ADR 0019, act 3).
        if (expr.type.name === "groovy.json.JsonSlurper" && expr.args.positional.length === 0 && expr.args.named.length === 0) return new JsonSlurper();
        throw new UnsupportedFeature(`\`new ${expr.type.name}\``, expr.pos);
      case "mapEntry":
      case "tuple":
        throw new UnsupportedFeature(`A ${expr.kind} expression`, expr.pos);
    }
  }

  private variable(expr: N.VariableExpr, scope: Scope): Value {
    const value = scope.get(expr.name);
    if (value !== undefined) return value;
    if (expr.name === "channel") return this.channelNamespace;
    if (expr.name === "params") return this.params;
    const workflow = this.workflows.get(expr.name);
    if (workflow !== undefined) return workflow;
    if (isTypeName(expr.name)) return new TypeToken(expr.name);
    throw new UnsupportedFeature(`The name \`${expr.name}\``, expr.pos);
  }

  private typeTest(value: Value, type: TypeToken, at: N.Position): boolean {
    try {
      return instanceOf(value, type.name);
    } catch (error) {
      throw located(error, at);
    }
  }

  private closure(expr: N.ClosureExpr, scope: Scope): Closure {
    if (expr.params.some((p) => p.defaultValue !== null || p.type !== null)) {
      throw new UnsupportedFeature("Closure parameters with a type or a default value", expr.pos);
    }
    return new Closure(expr.params.length, (args) => {
      const inner = this.bind(expr, args, scope);
      try {
        return this.exec(expr.body, inner);
      } catch (signal) {
        if (signal instanceof ReturnSignal) return signal.value;
        throw signal;
      }
    });
  }

  /** A scope with the closure's parameters bound; a closure with several parameters called with one list spreads it. */
  private bind(expr: N.ClosureExpr, args: Value[], scope: Scope): Scope {
    const names = expr.params.length === 0 ? ["it"] : expr.params.map((p) => p.name);
    const inner = new Scope(scope);
    let values = args;
    if (names.length > 1 && args.length === 1 && Array.isArray(args[0])) values = args[0];
    if (names.length > 1 && values.length !== names.length) {
      throw new ScriptError(`Closure expects ${names.length} parameters, got ${values.length}: ${format(values)}`, expr.pos);
    }
    names.forEach((name, i) => inner.declare(name, values[i] ?? null));
    return inner;
  }

  /**
   * The closure of `branch`, as the strict parser rewrites it
   * (OpCriteriaVisitor.BranchTransformer): the statements before the first
   * label run first; then the first label whose condition holds gives the
   * choice, and the value is the last expression of its block, or the
   * parameters (a list when there are several).
   */
  private branchCriteria(expr: N.ClosureExpr, scope: Scope): { labels: string[]; choose: (value: Value) => BranchChoice | null } {
    if (expr.params.some((p) => p.defaultValue !== null || p.type !== null)) {
      throw new UnsupportedFeature("Closure parameters with a type or a default value", expr.pos);
    }
    const preamble: N.Stmt[] = [];
    const blocks: { label: string; condition: N.Expr; code: N.Stmt[] }[] = [];
    for (const stmt of expr.body.statements) {
      const labels = stmt.kind === "expr" ? stmt.labels : [];
      if (labels.length > 1) throw new UnsupportedFeature("Several labels on one statement", stmt.pos);
      if (stmt.kind === "expr" && labels.length === 1) {
        if (blocks.some((b) => b.label === labels[0])) throw new ScriptError(`Branch label already declared: ${labels[0]}`, stmt.pos);
        blocks.push({ label: labels[0]!, condition: stmt.expr, code: [] });
      } else if (blocks.length > 0) {
        blocks.at(-1)!.code.push(stmt);
      } else if (stmt.kind === "return") {
        throw new UnsupportedFeature("`return` before the first label of a branch criteria", stmt.pos);
      } else {
        preamble.push(stmt);
      }
    }
    if (blocks.length === 0) throw new ScriptError("Branch criteria should declare at least one branch", expr.pos);
    for (const block of blocks) {
      // A closing `return value` gives the block's value like a closing expression (conformance case branch-return).
      const last = block.code.at(-1);
      if (last !== undefined && last.kind !== "expr" && last.kind !== "return") throw new ScriptError("Unexpected statement in branch condition", last.pos);
      if (block.code.slice(0, -1).some((st) => st.kind === "return")) throw new UnsupportedFeature("`return` before the end of a branch block", last?.pos);
    }
    const names = expr.params.length === 0 ? ["it"] : expr.params.map((p) => p.name);
    return {
      labels: blocks.map((b) => b.label),
      choose: (value) => {
        const inner = this.bind(expr, [value], scope);
        for (const stmt of preamble) this.exec(stmt, inner);
        for (const [choice, block] of blocks.entries()) {
          if (!truth(this.eval(block.condition, inner))) continue;
          const body = new Scope(inner);
          let result: Value = null;
          for (const stmt of block.code) result = stmt.kind === "return" ? (stmt.expr === null ? null : this.eval(stmt.expr, body)) : this.exec(stmt, body);
          if (block.code.length === 0) {
            const params = names.map((n) => inner.get(n) ?? null);
            result = params.length === 1 ? params[0]! : params;
          }
          return { choice, value: result };
        }
        return null;
      },
    };
  }

  /**
   * The closure of `multiMap`: the statements before the first label run
   * first; then every label gives one output, the value being the last
   * expression of its block, or the label's own expression when it has no
   * block (conformance case multi-map).
   */
  private multiMapCriteria(expr: N.ClosureExpr, scope: Scope): { labels: string[]; project: (value: Value) => Value[] } {
    if (expr.params.some((p) => p.defaultValue !== null || p.type !== null)) {
      throw new UnsupportedFeature("Closure parameters with a type or a default value", expr.pos);
    }
    const preamble: N.Stmt[] = [];
    const blocks: { label: string; head: N.Expr; code: N.Stmt[] }[] = [];
    for (const stmt of expr.body.statements) {
      const labels = stmt.kind === "expr" ? stmt.labels : [];
      if (labels.length > 1) throw new UnsupportedFeature("Several labels on one statement", stmt.pos);
      if (stmt.kind === "expr" && labels.length === 1) {
        if (blocks.some((b) => b.label === labels[0])) throw new ScriptError(`multiMap label already declared: ${labels[0]}`, stmt.pos);
        blocks.push({ label: labels[0]!, head: stmt.expr, code: [] });
      } else if (stmt.kind === "return") {
        throw new UnsupportedFeature("`return` in a multiMap criteria", stmt.pos);
      } else if (blocks.length > 0) {
        blocks.at(-1)!.code.push(stmt);
      } else {
        preamble.push(stmt);
      }
    }
    if (blocks.length === 0) throw new UnsupportedFeature("`multiMap` without a label", expr.pos);
    for (const block of blocks) {
      const last = block.code.at(-1);
      if (last !== undefined && last.kind !== "expr") throw new UnsupportedFeature("A statement other than an expression closing a multiMap block", last.pos);
    }
    return {
      labels: blocks.map((b) => b.label),
      project: (value) => {
        const inner = this.bind(expr, [value], scope);
        for (const stmt of preamble) this.exec(stmt, inner);
        return blocks.map((block) => {
          const body = new Scope(inner);
          let result: Value = this.eval(block.head, body);
          for (const stmt of block.code) result = this.exec(stmt, body);
          return result;
        });
      },
    };
  }

  /** A directive written as a closure, evaluated with `task` and the process inputs in scope. */
  private evalDirective(closure: N.ClosureExpr, variables: Readonly<Record<string, Value>>): Value {
    const scope = new Scope(null);
    for (const [name, value] of Object.entries(variables)) scope.declare(name, value);
    return this.closure(closure, scope).invoke([]);
  }

  callClosure(closure: Closure, args: Value[]): Value {
    return closure.invoke(args);
  }

  get virtualFs(): VirtualFs {
    return this.host.fs;
  }

  private binary(expr: N.BinaryExpr, scope: Scope): Value {
    const op = expr.op;
    if (op === "&&") return truth(this.eval(expr.left, scope)) && truth(this.eval(expr.right, scope));
    if (op === "||") return truth(this.eval(expr.left, scope)) || truth(this.eval(expr.right, scope));
    const left = this.eval(expr.left, scope);
    const right = this.eval(expr.right, scope);
    // `2 * 512.MB` and `1.5 * 1.h` multiply like `512.MB * 2` (probed; `2 + 1.GB` has no such rule).
    if (op === "*" && (typeof left === "number" || left instanceof Decimal)) {
      const swapped = right instanceof Duration ? durationBinary(op, right, left, expr.pos) : right instanceof MemoryUnit ? memoryBinary(op, right, left, expr.pos) : undefined;
      if (swapped !== undefined) return swapped;
    }
    if (left instanceof Duration) {
      const result = durationBinary(op, left, right, expr.pos);
      if (result !== undefined) return result;
    }
    if (left instanceof MemoryUnit) {
      const result = memoryBinary(op, left, right, expr.pos);
      if (result !== undefined) return result;
    }
    // Path / String resolves the string against the path (the documented `/` operator).
    if (op === "/" && left instanceof NfPath) return resolvePath(left.path, right, expr.pos);
    if (right instanceof Duration && (isNum(left) || left instanceof Decimal)) zeroDurationComparison(op, left, right, expr.pos);
    if (right instanceof MemoryUnit && (isNum(left) || left instanceof Decimal)) zeroMemoryComparison(op, left, right, expr.pos);
    if ((op === "=~" || op === "==~") && typeof left === "string" && (typeof right === "string" || right instanceof Pattern)) {
      const source = typeof right === "string" ? right : right.source;
      try {
        return op === "=~" ? new Matcher(source, left) : fullMatch(left, source, op);
      } catch (error) {
        throw located(error, expr.pos);
      }
    }
    switch (op) {
      case "in":
        if (right instanceof TypeToken) return this.typeTest(left, right, expr.pos);
        // `a in b` is `b.isCase(a)`: membership for a list, truth of the value for a map.
        if (right instanceof NfSet) return right.has(left);
        if (Array.isArray(right)) return right.some((item) => memberEquals(item, left));
        if (isMap(right)) return truth(right.get(mapKey(left, expr.pos)) ?? null);
        break;
      case "<=>": {
        // null is below every value, and equal to itself (conformance case null-compare).
        if (left === null || right === null) return left === right ? 0 : left === null ? -1 : 1;
        // Numbers (integers and decimals alike) and strings give -1, 0 or 1 (conformance cases list-methods, list-decimals).
        if (isNum(left) && isNum(right)) return Math.sign(compareNum(left, right));
        if (!(typeof left === "string" && typeof right === "string")) {
          throw new UnsupportedFeature(`Comparing a ${typeName(left)} with a ${typeName(right)} using \`<=>\``, expr.pos);
        }
        return left === right ? 0 : left < right ? -1 : 1;
      }
      case "==":
        return equals(left, right);
      case "!=":
        return !equals(left, right);
      case "<":
      case "<=":
      case ">":
      case ">=": {
        if (isNum(left) && isNum(right)) {
          const order = compareNum(left, right);
          return op === "<" ? order < 0 : op === "<=" ? order <= 0 : op === ">" ? order > 0 : order >= 0;
        }
        // null is below every value, and equal to itself: `null > 10` is false, `null < 10` true (conformance case null-compare).
        if (left === null || right === null) {
          const order = left === right ? 0 : left === null ? -1 : 1;
          return op === "<" ? order < 0 : op === "<=" ? order <= 0 : op === ">" ? order > 0 : order >= 0;
        }
        const both = typeof left === "string" && typeof right === "string";
        if (!both) throw new UnsupportedFeature(`Comparing a ${typeName(left)} with a ${typeName(right)}`, expr.pos);
        const l = left as number | string;
        const r = right as number | string;
        return op === "<" ? l < r : op === "<=" ? l <= r : op === ">" ? l > r : l >= r;
      }
      case "+":
        if (typeof left === "number" && typeof right === "number") return integer(left + right);
        if (isNum(left) && isNum(right)) return add(left, right);
        if (typeof left === "string") return left + format(right);
        // Map.plus: a new map, the right one's entries override (conformance case map-plus).
        if (isMap(left) && isMap(right)) return new Map([...left, ...right]);
        if (left instanceof NfSet) return setPlus(left, right);
        // List.plus: a list is concatenated, any other value appended (conformance case list-gaps).
        if (Array.isArray(left)) return listPlus(left, right);
        break;
      case "<<":
        // Groovy leftShift: appends to the list (or adds the map's entries) in place
        // and returns the same object (conformance case left-shift).
        if (Array.isArray(left)) {
          left.push(right);
          return left;
        }
        if (left instanceof NfSet) {
          left.add(right);
          return left;
        }
        if (isMap(left) && isMap(right)) {
          for (const [k, v] of right) left.set(k, v);
          return left;
        }
        if (typeof left === "number" && typeof right === "number") return bitwise(op, left, right);
        break;
      case "-":
      case "*":
      case "%":
      case "/":
      case "**": {
        if (op === "*" && typeof left === "string" && typeof right === "number") return repeat(left, right, expr.pos);
        if (op === "-" && left instanceof NfSet) return setMinus(left, right);
        if (op === "-" && Array.isArray(left)) return listMinus(left, right);
        if (op === "-" && typeof left === "string" && typeof right === "string") {
          // Removes the first occurrence (conformance case numbers-loops-classes).
          const idx = left.indexOf(right);
          return idx < 0 ? left : left.slice(0, idx) + left.slice(idx + right.length);
        }
        if (op === "-" && isMap(left) && isMap(right)) {
          const kept: GMap = new Map();
          for (const [k, v] of left) if (!(right.has(k) && equals(right.get(k) ?? null, v))) kept.set(k, v);
          return kept;
        }
        if (!isNum(left) || !isNum(right)) break;
        const ints = typeof left === "number" && typeof right === "number";
        if (op === "-") return ints ? integer(left - right) : subtract(left, right);
        if (op === "*") return ints ? integer(left * right) : multiply(left, right);
        if (op === "**") return power(left, right, expr.pos);
        if (op === "%") {
          if (ints && right === 0) throw new ScriptError("/ by zero", expr.pos);
          return ints ? integer(left % right) : remainder(left, right, expr.pos);
        }
        // `/` is a BigDecimal division in Groovy, even on two integers (conformance case numbers).
        return divide(left, right, expr.pos);
      }
      case "&":
      case "|":
      case "^":
      case ">>":
        if (op === "^" && typeof left === "boolean" && typeof right === "boolean") return left !== right;
        if (typeof left === "number" && typeof right === "number") return bitwise(op, left, right);
        break;
    }
    throw new UnsupportedFeature(`The operator \`${op}\` on a ${typeName(left)} and a ${typeName(right)}`, expr.pos);
  }

  private call(expr: N.MethodCallExpr, scope: Scope): Value {
    const name = memberName(expr.method);
    if (expr.spread) {
      if (expr.object === null) throw new UnsupportedFeature("The spread operator `*.` without an object", expr.pos);
      const spread = this.eval(expr.object, scope);
      if (spread === null) return null;
      const args = expr.args.positional.map((a) => this.eval(a, scope));
      if (expr.args.named.length > 0) throw new UnsupportedFeature("The spread operator `*.` with named arguments", expr.pos);
      return spreadItems(spread, expr.pos).map((item) => (item === null ? null : method(item, name, args, this, expr.pos)));
    }
    const named: Named = new Map();
    for (const entry of expr.args.named) {
      named.set(String(mapKey(this.eval(entry.key, scope), entry.pos)), this.eval(entry.value, scope));
    }
    if (expr.object === null) {
      const args = expr.args.positional.map((a) => this.eval(a, scope));
      return this.callFunction(name, named, args, expr.pos);
    }
    const object = this.eval(expr.object, scope);
    if (object === null && expr.safe) return null;
    if (object instanceof ChannelOut && object.sole === null && name === "set") return this.setOutputs(object, expr, scope);
    if (object instanceof Channel && name === "branch") {
      const [criteria, ...rest] = expr.args.positional;
      if (criteria?.kind !== "closure" || rest.length > 0 || named.size > 0) throw new UnsupportedFeature("`branch` without a closure as its only argument", expr.pos);
      try {
        const { labels, choose } = this.branchCriteria(criteria, scope);
        return branch(this.ops, object, labels, choose, expr.method.pos ?? expr.pos);
      } catch (error) {
        throw located(error, expr.pos);
      }
    }
    if (object instanceof Channel && name === "multiMap") {
      const [criteria, ...rest] = expr.args.positional;
      if (criteria?.kind !== "closure" || rest.length > 0 || named.size > 0) throw new UnsupportedFeature("`multiMap` without a closure as its only argument", expr.pos);
      try {
        const { labels, project } = this.multiMapCriteria(criteria, scope);
        return multiMap(this.ops, object, labels, project, expr.method.pos ?? expr.pos);
      } catch (error) {
        throw located(error, expr.pos);
      }
    }
    if (object instanceof Channel && (name === "set" || name === "tap")) return this.nameOperator(object, name, expr, scope);
    const args = expr.args.positional.map((a) => this.eval(a, scope));
    try {
      const at = expr.method.pos ?? expr.pos;
      // A workflow with one `emit:` is used as a channel: `w(x).view()`.
      if (object instanceof ChannelOut && object.sole !== null) return channelOperator(this.ops, object.sole, name, named, args, at);
      if (object instanceof ChannelNamespace) return channelFactory(this.ops, name, named, args, at);
      if (object instanceof Channel) return channelOperator(this.ops, object, name, named, args, at);
      if (named.size > 0) throw new UnsupportedFeature(`Named arguments of \`${name}\``);
      return method(object, name, args, this, expr.pos);
    } catch (error) {
      throw located(error, expr.pos);
    }
  }

  /** `set { name }` and `tap { name }`: the closure holds only the name of the variable to declare. */
  private nameOperator(object: Channel, name: "set" | "tap", expr: N.MethodCallExpr, scope: Scope): Value {
    const [closure, ...rest] = expr.args.positional;
    const only = closure?.kind === "closure" && closure.body.statements.length === 1 ? closure.body.statements[0]! : null;
    if (rest.length > 0 || expr.args.named.length > 0 || only?.kind !== "expr" || only.expr.kind !== "variable" || closure?.kind !== "closure" || closure.params.length > 0) {
      throw new UnsupportedFeature(`\`${name}\` without a closure holding only a variable name`, expr.pos);
    }
    try {
      const at = expr.method.pos ?? expr.pos;
      if (name === "set") {
        scope.declare(only.expr.name, object);
        return null;
      }
      const { out, copy } = tap(this.ops, object, at);
      scope.declare(only.expr.name, copy);
      return out;
    } catch (error) {
      throw located(error, expr.pos);
    }
  }

  /** `set { name }` on several outputs (`multiMap`, `branch`): the name holds the outputs. */
  private setOutputs(object: ChannelOut, expr: N.MethodCallExpr, scope: Scope): Value {
    const [closure, ...rest] = expr.args.positional;
    const only = closure?.kind === "closure" && closure.body.statements.length === 1 ? closure.body.statements[0]! : null;
    if (rest.length > 0 || expr.args.named.length > 0 || only?.kind !== "expr" || only.expr.kind !== "variable" || closure?.kind !== "closure" || closure.params.length > 0) {
      throw new UnsupportedFeature("`set` without a closure holding only a variable name", expr.pos);
    }
    scope.declare(only.expr.name, object);
    return null;
  }

  private callFunction(name: string, named: Named, args: Value[], at: N.Position): Value {
    if (named.size > 0) {
      // Named arguments of a function gather in a map, passed as its first argument (conformance case numbers-loops-classes).
      const fn = this.functions.get(name);
      if (fn === undefined || this.processes?.has(name) || this.workflows.has(name)) throw new UnsupportedFeature(`Named arguments of \`${name}\``, at);
      return this.callUserFunction(fn, [new Map(named) as GMap, ...args], at);
    }
    if (this.processes?.has(name)) return this.processes.call(name,args,at);
    const workflow = this.workflows.get(name);
    if (workflow !== undefined) return this.callWorkflow(workflow, args, at);
    const fn = this.functions.get(name);
    if (fn !== undefined) return this.callUserFunction(fn, args, at);
    if (name === "file") {
      const path = args[0];
      if (args.length !== 1 || typeof path !== "string") throw new UnsupportedFeature("`file` with an argument that is not a single string", at);
      if (/[*?{[]/.test(path)) throw new UnsupportedFeature("`file` with a glob pattern", at);
      return new NfPath(this.host.fs.resolve(path));
    }
    if (name === "files") {
      // The files of a glob pattern (unordered in Nextflow: sort them before relying on the order).
      const pattern = args[0];
      if (args.length !== 1 || typeof pattern !== "string") throw new UnsupportedFeature("`files` with an argument that is not a single string", at);
      try {
        return this.host.fs.match(pattern);
      } catch (error) {
        throw located(error, at);
      }
    }
    if (name === "print" && args.length === 1) {
      this.host.print(format(args[0]!));
      return null;
    }
    if (name === "printf" && args.length >= 1) {
      if (typeof args[0] !== "string") throw new UnsupportedFeature("`printf` with a format that is not a string", at);
      try {
        this.host.print(printfText(args[0], args.slice(1)));
      } catch (error) {
        throw located(error, at);
      }
      return null;
    }
    // `tuple(a, b)` is the list [a, b] (an ArrayTuple in Nextflow, printed as a list; conformance case tuple-function).
    if (name === "tuple") return [...args];
    if (name === "println" && args.length <= 1) {
      this.host.println(args.length === 0 ? "" : format(args[0]!));
      return null;
    }
    throw new UnsupportedFeature(`The function \`${name}\``, at);
  }

  /** A function sees only its parameters and the other functions, not the workflow's variables. */
  private callUserFunction(fn: N.FunctionNode, args: Value[], at: N.Position): Value {
    const required = fn.params.filter((p) => p.defaultValue === null).length;
    if (args.length < required || args.length > fn.params.length) {
      throw new ScriptError(`No signature of method: ${fn.name}() is applicable for ${args.length} argument(s)`, at);
    }
    const scope = new Scope(null);
    // A default value is evaluated in the function's scope, after the parameters before it (conformance case typed-declarations).
    fn.params.forEach((p, i) => scope.declare(p.name, i < args.length ? args[i]! : this.eval(p.defaultValue!, scope)));
    try {
      return this.exec(fn.body, scope);
    } catch (signal) {
      if (signal instanceof ReturnSignal) return signal.value;
      throw signal;
    }
  }
}

// -- helpers ------------------------------------------------------------------------

function refuseDeclarations(script: N.ScriptNode, allowProcesses: boolean): void {
  const first = script.includes[0] ?? (allowProcesses ? undefined : script.processes[0]) ?? script.outputs ?? script.opaque[0];
  if (first === undefined || first === null) return;
  const what: Record<N.Declaration["kind"], string> = {
    include: "`include` (a level is a single file: write the workflow or the function in it)",
    paramV1: "`params`",
    params: "The `params` block",
    process: "Processes",
    function: "Functions",
    output: "The `output` block",
    opaque: "This declaration",
    workflow: "Named workflows",
  };
  throw new UnsupportedFeature(what[first.kind], first.pos);
}

function located(error: unknown, at: N.Position): unknown {
  if (error instanceof UnsupportedFeature && error.pos === null) return new UnsupportedFeature(error.feature, at);
  if (error instanceof ScriptError && error.pos === null) return new ScriptError(error.message, at);
  return error;
}

function constant(expr: N.ConstantExpr): Value {
  if (typeof expr.value === "number" && /^[0-9]+\.[0-9]+$/.test(expr.verbatim ?? "")) return parseDecimalLiteral(expr.verbatim!);
  if (typeof expr.value === "number" && !/^[0-9]+$/.test(expr.verbatim ?? "")) {
    throw new UnsupportedFeature(`The number literal ${expr.verbatim ?? expr.value}`, expr.pos);
  }
  if (typeof expr.value === "number") return integer(expr.value);
  return expr.value;
}

function memberName(expr: N.Expr): string {
  if (expr.kind === "constant" && typeof expr.value === "string") return expr.value;
  throw new UnsupportedFeature("A dynamic member name", expr.pos);
}

/** `object[key] = value` and `object.key = value`: a map takes the key, a list the position (padded with nulls, as Groovy does). */
function store(object: Value, key: Value, value: Value, at: N.Position): void {
  if (object === null) throw new ScriptError(`Cannot set property '${format(key)}' on null object`, at);
  if (isMap(object)) {
    object.set(mapKey(key, at), value);
    return;
  }
  if (Array.isArray(object) && !(object instanceof Range) && !(object instanceof Bag) && typeof key === "number") {
    const position = key < 0 ? object.length + key : key;
    if (position < 0) throw new ScriptError(`Negative array index [${key}] too large for array size ${object.length}`, at);
    while (object.length < position) object.push(null);
    object[position] = value;
    return;
  }
  throw new UnsupportedFeature(`Assigning to a ${typeName(object)}${typeof key === "number" || typeof key === "string" ? "" : " with this key"}`, at);
}

/** What `*.` runs over: the elements of a list or a set, the entries of a map. */
function spreadItems(value: Value, at: N.Position): Value[] {
  if (Array.isArray(value)) return [...value];
  if (value instanceof NfSet) return [...value.items];
  if (isMap(value)) return [...value].map(([k, v]) => new MapEntry(k, v));
  throw new UnsupportedFeature(`The spread operator \`*.\` on a ${typeName(value)}`, at);
}

function mapKey(value: Value, at: N.Position): MapKey {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  throw new UnsupportedFeature(`A map key of type ${typeName(value)}`, at);
}

function destructure(value: Value, count: number, at: N.Position): Value[] {
  if (!Array.isArray(value) || value.length !== count) {
    throw new UnsupportedFeature(`Destructuring a ${typeName(value)} into ${count} variables`, at);
  }
  return value;
}

/** `value.class` and `value.getClass()`. */
class ClassRef extends RuntimeObject {
  constructor(
    readonly simpleName: string,
    readonly fullName: string,
  ) {
    super();
  }
  describe(): string {
    return "Class";
  }
  override text(): string {
    return `class ${this.fullName}`;
  }
}

function classOf(object: Value, at: N.Position): Value {
  if (typeof object === "number") return new ClassRef("Integer", "java.lang.Integer");
  if (object instanceof Decimal) return new ClassRef("BigDecimal", "java.math.BigDecimal");
  if (typeof object === "boolean") return new ClassRef("Boolean", "java.lang.Boolean");
  if (Array.isArray(object) && !(object instanceof Bag)) return new ClassRef("ArrayList", "java.util.ArrayList");
  throw new UnsupportedFeature(`The class of a ${typeName(object)} (the simulator cannot tell a String from a GString, and knows no Java class for the others)`, at);
}

/** Integer methods that call a closure or compare (conformance case numbers-loops-classes). */
function integerMethod(n: number, name: string, args: Value[], interp: Interpreter, at: N.Position): Value {
  if (name === "compareTo") {
    const other = args[0];
    if (args.length !== 1 || typeof other !== "number") throw new UnsupportedFeature("`compareTo` with something other than an integer", at);
    return Math.sign(n - other);
  }
  const closure = args.at(-1);
  if (!(closure instanceof Closure)) throw new UnsupportedFeature(`\`${name}\` without a closure`, at);
  const call = (i: number) => interp.callClosure(closure, [i]);
  if (name === "times") {
    if (args.length !== 1) throw new UnsupportedFeature("`times` with arguments", at);
    for (let i = 0; i < n; i++) call(i);
    return null;
  }
  if (name === "upto" || name === "downto") {
    const to = args[0];
    if (args.length !== 2 || typeof to !== "number") throw new UnsupportedFeature(`\`${name}\` with something other than a number and a closure`, at);
    if (name === "upto" && to < n) throw new ScriptError(`The argument (${to}) to upto() cannot be less than the value (${n}) it's called on.`, at);
    if (name === "downto" && to > n) throw new ScriptError(`The argument (${to}) to downto() cannot be greater than the value (${n}) it's called on.`, at);
    if (name === "upto") for (let i = n; i <= to; i++) call(i);
    else for (let i = n; i >= to; i--) call(i);
    return null;
  }
  const [to, by] = args;
  if (args.length !== 3 || typeof to !== "number" || typeof by !== "number") throw new UnsupportedFeature("`step` with something other than two numbers and a closure", at);
  if (by === 0 || (by > 0 && to < n) || (by < 0 && to > n)) throw new ScriptError(`Infinite loop in ${n}.step(${to}, ${by})`, at);
  for (let i = n; by > 0 ? i < to : i > to; i += by) call(i);
  return null;
}

/** `String.valueOf`, `String.format`, `Integer.parseInt`, `Integer.valueOf`. */
function staticMethod(type: string, name: string, args: Value[], at: N.Position): Value {
  if (type === "String" && name === "valueOf" && args.length === 1) return args[0] === null ? "null" : format(args[0]!);
  if (type === "String" && name === "format" && typeof args[0] === "string") return printfText(args[0], args.slice(1));
  if (type === "Integer" && (name === "parseInt" || name === "valueOf") && args.length === 1) {
    const arg = args[0];
    if (typeof arg === "number" && name === "valueOf") return arg;
    if (typeof arg !== "string") throw new UnsupportedFeature(`\`Integer.${name}\` with something other than a text`, at);
    const value = Number(arg);
    if (!/^[+-]?[0-9]+$/.test(arg) || value < -2147483648 || value > 2147483647) throw new ScriptError(`For input string: "${arg}"`, at);
    return value;
  }
  throw new UnsupportedFeature(`The static method \`${type}.${name}\``, at);
}

function property(object: Value, name: string, fs: VirtualFs, at: N.Position): Value {
  if (object === null) throw new ScriptError(`Cannot get property '${name}' on null object`, at);
  if (isMap(object)) return object.get(name) ?? null;
  if (name === "class") return classOf(object, at);
  if (object instanceof ClassRef && (name === "simpleName" || name === "name")) return name === "name" ? object.fullName : object.simpleName;
  if (object instanceof MapEntry && (name === "key" || name === "value")) return object[name];
  if (object instanceof ErrorValue && name === "message") return object.message;
  if (isNum(object)) {
    const duration = durationSuffix(object, name, at);
    if (duration !== undefined) return duration;
    const memory = memorySuffix(object, name, at);
    if (memory !== undefined) return memory;
  }
  if (object instanceof MemoryUnit) {
    const converted = memoryGetter(object, name, "property");
    if (converted !== undefined) return converted;
  }
  if (object instanceof Duration) {
    const converted = durationGetter(object, name, "property");
    if (converted !== undefined) return converted;
  }
  if (object instanceof WorkflowRef && name === "out") {
    if (object.out === null) {
      throw new ScriptError(`Access to '${object.node.name}.out' is undefined since the workflow '${object.node.name}' has not been invoked before accessing the output attribute`, at);
    }
    return object.out;
  }
  if (object instanceof ChannelOut) {
    try {
      return object.get(name);
    } catch (error) {
      throw located(error, at);
    }
  }
  if (object instanceof NfPath) {
    if (object.path === fs.launchDir && ["name", "baseName", "simpleName", "extension"].includes(name)) {
      throw new UnsupportedFeature(`The \`${name}\` of the launch directory: it is the name of the folder the script runs in`, at);
    }
    const fileName = object.name;
    const dot = fileName.lastIndexOf(".");
    switch (name) {
      case "name":
        return fileName;
      case "baseName":
        return dot < 0 ? fileName : fileName.slice(0, dot);
      case "simpleName":
        return fileName.indexOf(".", 1) > 0 ? fileName.slice(0, fileName.indexOf(".", 1)) : fileName;
      case "extension":
        return dot < 0 ? "" : fileName.slice(dot + 1);
      case "text":
        try {
          return fs.read(object);
        } catch (error) {
          throw located(error, at);
        }
    }
    const other = pathProperty(object, name, fs, at);
    if (other !== undefined) return other;
  }
  // `list.name` is `list*.name` (Groovy's GPath).
  if (Array.isArray(object) && !(object instanceof Range)) return object.map((item) => (item === null ? null : property(item, name, fs, at)));
  throw new UnsupportedFeature(`The property \`${name}\` of a ${typeName(object)}`, at);
}

function index(object: Value, key: Value, at: N.Position): Value {
  if (object === null) throw new ScriptError("Cannot invoke method getAt() on null object", at);
  if (isMap(object)) return object.get(mapKey(key, at)) ?? null;
  if (object instanceof Matcher && typeof key === "number") return object.all()[key < 0 ? object.all().length + key : key] ?? null;
  if (key instanceof Range && (Array.isArray(object) || typeof object === "string")) return indexRange(object, key, at);
  if (typeof key === "number" && Array.isArray(object)) {
    // List.getAt: negative indexes count from the end; past the end is null, before the start an error.
    if (key < -object.length) throw new ScriptError(`Negative array index [${key}] too large for array size ${object.length}`, at);
    return object[key < 0 ? object.length + key : key] ?? null;
  }
  if (typeof key === "number" && typeof object === "string") {
    return charAt(object, key, at);
  }
  throw new UnsupportedFeature(`Indexing a ${typeName(object)} with a ${typeName(key)}`, at);
}

function stringArg(args: Value[], i: number, name: string): string {
  const value = args[i];
  if (typeof value !== "string") throw new UnsupportedFeature(`\`${name}\` with an argument that is not a string`);
  return value;
}

function closureArg(args: Value[], name: string): Closure {
  const value = args[0];
  if (args.length !== 1 || !(value instanceof Closure)) throw new UnsupportedFeature(`\`${name}\` without a closure as its only argument`);
  return value;
}

/**
 * Calls the closure of a map method on one entry: a closure with two
 * parameters gets the key and the value, one with one parameter (or `it`)
 * gets the entry (conformance case map-iteration).
 */
/** The natural order of numbers, strings and booleans of one kind (anything else was not probed). */
function naturalCompare(a: Value, b: Value, at: N.Position): number {
  if (isNum(a) && isNum(b)) return Math.sign(compareNum(a, b));
  if (typeof a === "string" && typeof b === "string") return a === b ? 0 : a < b ? -1 : 1;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  throw new UnsupportedFeature(`Ordering a ${typeName(a)} and a ${typeName(b)}: only numbers, strings or booleans of one kind`, at);
}

function orderOf(value: Value, at: N.Position): number {
  if (typeof value !== "number") throw new UnsupportedFeature("A comparator that does not return an integer", at);
  return value;
}

function mapCall(interp: Interpreter, closure: Closure, [key, value]: [MapKey, Value], name: string): Value {
  if (closure.paramCount === 2) return interp.callClosure(closure, [key, value]);
  if (closure.paramCount <= 1) return interp.callClosure(closure, [new MapEntry(key, value)]);
  throw new UnsupportedFeature(`\`${name}\` on a map with a closure of ${closure.paramCount} parameters: take the entry, or a key and a value`);
}

/** The Groovy methods of the subset, on strings, lists and maps. */
/** Methods whose answer does not depend on the container, so a set answers like the list of its elements in table order. */
const SET_AS_LIST = new Set(["collect", "collectMany", "any", "every", "find", "inject", "sum", "max", "min", "join", "sort", "toSorted", "groupBy"]);

function setMethod(set: NfSet, name: string, args: Value[], interp: Interpreter, at: N.Position): Value {
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  };
  switch (name) {
    case "size":
      arity(0);
      return set.size;
    case "isEmpty":
      arity(0);
      return set.size === 0;
    case "contains":
      arity(1);
      return set.has(args[0]!);
    case "toList":
      arity(0);
      return [...set.items];
    case "toSet":
      arity(0);
      return NfSet.hashed(set.items, set.size);
    case "plus":
      arity(1);
      return setPlus(set, args[0]!);
    case "minus":
      arity(1);
      return setMinus(set, args[0]!);
    case "intersect":
      arity(1);
      return setIntersect(set, args[0]!);
    case "add":
      arity(1);
      return set.add(args[0]!);
    case "first":
    case "head":
    case "last":
      arity(0);
      if (set.size === 0) throw new UnsupportedFeature(`\`${name}\` of an empty set: the error Nextflow gives was not checked`, at);
      return name === "last" ? set.items.at(-1)! : set.items[0]!;
    case "each":
    case "eachWithIndex": {
      arity(1);
      const closure = closureArg(args, name);
      set.items.forEach((item, i) => (name === "each" ? interp.callClosure(closure, [item]) : interp.callClosure(closure, [item, i])));
      return set;
    }
    case "findAll": {
      const closure = closureArg(args, name);
      return NfSet.linkedFrom(set.items.filter((item) => truth(interp.callClosure(closure, [item]))));
    }
  }
  if (SET_AS_LIST.has(name)) return method([...set.items], name, args, interp, at);
  throw new UnsupportedFeature(`The method \`${name}\` of a Set`, at);
}

function method(object: Value, name: string, args: Value[], interp: Interpreter, at: N.Position): Value {
  if (object instanceof ErrorValue && name === "getMessage" && args.length === 0) return object.message;
  // `null.is(x)` is Object.is: identity, so true only against null (conformance case null-is).
  if (object === null && name === "is" && args.length === 1) return args[0] === null;
  if (object === null) throw new ScriptError(`Cannot invoke method ${name}() on null object`, at);
  checkMissingMethod(object, name, args, at);
  const arity = (n: number) => {
    if (args.length !== n) throw new UnsupportedFeature(`\`${name}\` with ${args.length} arguments`);
  };
  if (object instanceof Matcher) {
    arity(0);
    if (name === "find") return object.find();
    if (name === "matches") return object.matches();
    if (name === "groupCount") return object.groupCount;
    if (name === "size" || name === "count") return object.all().length;
    throw new UnsupportedFeature(`The method \`${name}\` of a Matcher`, at);
  }
  if (name === "toString" && args.length === 0 && (Array.isArray(object) || isMap(object) || typeof object === "boolean" || typeof object === "number" || object instanceof Decimal || object instanceof MapEntry)) return format(object);
  if (object instanceof MapEntry && args.length === 0 && (name === "getKey" || name === "getValue")) return name === "getKey" ? object.key : object.value;
  if (object instanceof JsonSlurper) {
    const text = args[0];
    if (name !== "parseText" || args.length !== 1 || typeof text !== "string") throw new UnsupportedFeature(`The method \`${name}\` of a JsonSlurper other than \`parseText(text)\``, at);
    try {
      return parseJson(text);
    } catch (error) {
      throw located(error, at);
    }
  }
  if (name === "getClass" && args.length === 0) return classOf(object, at);
  if (object instanceof TypeToken) return staticMethod(object.name, name, args, at);
  if (typeof object === "number" && ["times", "upto", "downto", "step", "compareTo"].includes(name)) return integerMethod(object, name, args, interp, at);
  if (typeof object === "string") {
    if (name === "each") {
      const closure = closureArg(args, name);
      for (const char of object) interp.callClosure(closure, [char]);
      return object;
    }
    if (name === "eachLine") {
      const closure = closureArg(args, name);
      let last: Value = null;
      for (const [index, line] of readLines(object).entries()) {
        last = interp.callClosure(closure, closure.paramCount === 2 ? [line, index] : [line]);
      }
      return last;
    }
    if (["collect", "any", "every", "findAll", "find", "inject"].includes(name)) return method([...object], name, args, interp, at);
    const result = stringMethod(object, name, args, at);
    if (result !== undefined) return result;
  } else if (Array.isArray(object)) {
    const handled = listMethod(object, name, args, (closure, values) => interp.callClosure(closure, values), at);
    if (handled !== NOT_HANDLED) return handled;
    switch (name) {
      case "size":
        arity(0);
        return object.length;
      case "isEmpty":
        arity(0);
        return object.length === 0;
      case "first":
      case "last":
        arity(0);
        if (object.length === 0) throw new ScriptError(`Cannot access ${name}() element from an empty List`, at);
        return name === "first" ? object[0]! : object.at(-1)!;
      case "contains":
        arity(1);
        return object.some((item) => memberEquals(item, args[0]!));
      case "indexOf":
        arity(1);
        return object.findIndex((item) => memberEquals(item, args[0]!));
      case "join":
        arity(1);
        return object.map(format).join(stringArg(args, 0, name));
      case "toList":
        arity(0);
        return [...object];
      case "collect": {
        const closure = closureArg(args, name);
        return object.map((item) => interp.callClosure(closure, [item]));
      }
      case "findAll": {
        const closure = closureArg(args, name);
        return object.filter((item) => truth(interp.callClosure(closure, [item])));
      }
      case "find": {
        const closure = closureArg(args, name);
        return object.find((item) => truth(interp.callClosure(closure, [item]))) ?? null;
      }
      case "each": {
        const closure = closureArg(args, name);
        for (const item of object) interp.callClosure(closure, [item]);
        return object;
      }
      case "countBy": {
        const closure = closureArg(args, name);
        const counts: GMap = new Map();
        for (const item of object) {
          const key = mapKey(interp.callClosure(closure, [item]), at);
          counts.set(key, ((counts.get(key) as number | undefined) ?? 0) + 1);
        }
        return counts;
      }
      case "findIndexOf":
      case "findLastIndexOf": {
        const closure = closureArg(args, name);
        const found = (name === "findIndexOf" ? object : [...object].reverse()).findIndex((item) => truth(interp.callClosure(closure, [item])));
        if (found < 0) return -1;
        return name === "findIndexOf" ? found : object.length - 1 - found;
      }
      case "groupBy": {
        const closure = closureArg(args, name);
        const groups: GMap = new Map();
        for (const item of object) {
          const key = mapKey(interp.callClosure(closure, [item]), at);
          const group = groups.get(key);
          if (group === undefined) groups.set(key, [item]);
          else (group as Value[]).push(item);
        }
        return groups;
      }
    }
  } else if (object instanceof NfSet) {
    return setMethod(object, name, args, interp, at);
  } else if (isMap(object)) {
    switch (name) {
      case "size":
        arity(0);
        return object.size;
      case "keySet":
        arity(0);
        return [...object.keys()];
      case "values":
        arity(0);
        return [...object.values()];
      case "containsKey":
        arity(1);
        return object.has(mapKey(args[0]!, at));
      case "each": {
        const closure = closureArg(args, name);
        for (const entry of object) mapCall(interp, closure, entry, name);
        return object;
      }
      case "collect": {
        const closure = closureArg(args, name);
        return [...object].map((entry) => mapCall(interp, closure, entry, name));
      }
      case "findAll": {
        const closure = closureArg(args, name);
        const kept: GMap = new Map();
        for (const entry of object) if (truth(mapCall(interp, closure, entry, name))) kept.set(entry[0], entry[1]);
        return kept;
      }
      case "find": {
        const closure = closureArg(args, name);
        for (const entry of object) if (truth(mapCall(interp, closure, entry, name))) return new MapEntry(entry[0], entry[1]);
        return null;
      }
      case "any": {
        const closure = closureArg(args, name);
        return [...object].some((entry) => truth(mapCall(interp, closure, entry, name)));
      }
      case "every": {
        const closure = closureArg(args, name);
        return [...object].every((entry) => truth(mapCall(interp, closure, entry, name)));
      }
      case "count": {
        const closure = closureArg(args, name);
        return [...object].filter((entry) => truth(mapCall(interp, closure, entry, name))).length;
      }
      case "findResults": {
        // Drops the null results, like the list method (conformance case map-gaps).
        const closure = closureArg(args, name);
        return [...object].map((entry) => mapCall(interp, closure, entry, name)).filter((result) => result !== null);
      }
      case "groupBy": {
        // Each group is a map of the entries that share the key.
        const closure = closureArg(args, name);
        const groups: GMap = new Map();
        for (const entry of object) {
          const key = mapKey(mapCall(interp, closure, entry, name), at);
          let group = groups.get(key) as GMap | undefined;
          if (group === undefined) groups.set(key, (group = new Map()));
          group.set(entry[0], entry[1]);
        }
        return groups;
      }
      case "collectEntries": {
        // The closure returns a one-entry map, or a [key, value] pair; a later key overwrites an earlier one.
        const closure = closureArg(args, name);
        const result: GMap = new Map();
        for (const entry of object) {
          const returned = mapCall(interp, closure, entry, name);
          if (isMap(returned)) for (const [k, v] of returned) result.set(k, v);
          else if (returned instanceof MapEntry) result.set(returned.key, returned.value);
          else if (Array.isArray(returned) && returned.length === 2) result.set(mapKey(returned[0]!, at), returned[1]!);
          else throw new UnsupportedFeature("`collectEntries` with a closure that does not return a map or a [key, value] pair", at);
        }
        return result;
      }
      case "inject": {
        if (args.length !== 2 || !(args[1] instanceof Closure) || (args[1].paramCount !== 2 && args[1].paramCount !== 3)) {
          throw new UnsupportedFeature("`inject` on a map other than `inject(initial) { acc, entry -> ... }` or `{ acc, k, v -> ... }`", at);
        }
        let acc: Value = args[0] ?? null;
        for (const [k, v] of object) acc = interp.callClosure(args[1], args[1].paramCount === 3 ? [acc, k, v] : [acc, new MapEntry(k, v)]);
        return acc;
      }
      case "get": {
        // `get(key, default)` stores the default when the key is missing (probed).
        if (args.length === 1) return object.get(mapKey(args[0]!, at)) ?? null;
        if (args.length !== 2) throw new UnsupportedFeature(`\`get\` with ${args.length} arguments`, at);
        const key = mapKey(args[0]!, at);
        if (!object.has(key)) object.set(key, args[1]!);
        return object.get(key) ?? null;
      }
      case "getOrDefault": {
        arity(2);
        const key = mapKey(args[0]!, at);
        return object.has(key) ? (object.get(key) ?? null) : args[1]!;
      }
      case "isEmpty":
        arity(0);
        return object.size === 0;
      case "entrySet":
        arity(0);
        return [...object].map(([k, v]) => new MapEntry(k, v));
      case "containsValue":
        arity(1);
        return [...object.values()].some((v) => equals(v, args[0]!));
      case "put": {
        arity(2);
        const key = mapKey(args[0]!, at);
        const previous = object.get(key) ?? null;
        object.set(key, args[1]!);
        return previous;
      }
      case "putAll":
        arity(1);
        if (!isMap(args[0] ?? null)) throw new UnsupportedFeature("`putAll` with an argument that is not a map", at);
        for (const [k, v] of args[0] as GMap) object.set(k, v);
        return null;
      case "remove": {
        arity(1);
        const key = mapKey(args[0]!, at);
        const previous = object.get(key) ?? null;
        object.delete(key);
        return previous;
      }
      case "clear":
        arity(0);
        object.clear();
        return null;
      case "subMap": {
        arity(1);
        if (!Array.isArray(args[0])) throw new UnsupportedFeature("`subMap` with an argument that is not a list", at);
        const sub: GMap = new Map();
        for (const k of args[0]) {
          const key = mapKey(k, at);
          if (object.has(key)) sub.set(key, object.get(key)!);
        }
        return sub;
      }
      case "eachWithIndex": {
        arity(1);
        const closure = closureArg(args, name);
        let i = 0;
        for (const [k, v] of object) {
          if (closure.paramCount === 2) interp.callClosure(closure, [new MapEntry(k, v), i++]);
          else if (closure.paramCount === 3) interp.callClosure(closure, [k, v, i++]);
          else throw new UnsupportedFeature("`eachWithIndex` on a map with a closure that does not take (entry, index) or (key, value, index)", at);
        }
        return object;
      }
      case "countBy": {
        const closure = closureArg(args, name);
        const counts: GMap = new Map();
        for (const entry of object) {
          const key = mapKey(mapCall(interp, closure, entry, name), at);
          counts.set(key, ((counts.get(key) as number | undefined) ?? 0) + 1);
        }
        return counts;
      }
      case "sort":
      case "toSorted": {
        // A comparator over two entries, or a closure of one entry that gives the key; without closure, by key.
        const entries = [...object].map(([k, v]) => new MapEntry(k, v));
        let order: (a: MapEntry, b: MapEntry) => number;
        if (args.length === 0) order = (a, b) => naturalCompare(a.key, b.key, at);
        else {
          const closure = closureArg(args, name);
          if (closure.paramCount === 2) order = (a, b) => orderOf(interp.callClosure(closure, [a, b]), at);
          else if (closure.paramCount === 1) order = (a, b) => naturalCompare(interp.callClosure(closure, [a]), interp.callClosure(closure, [b]), at);
          else throw new UnsupportedFeature(`\`${name}\` on a map with a closure of ${closure.paramCount} parameters`, at);
        }
        return new Map(entries.sort(order).map((e) => [e.key, e.value]));
      }
      case "max":
      case "min": {
        const closure = closureArg(args, name);
        if (closure.paramCount > 2) throw new UnsupportedFeature(`\`${name}\` on a map with a closure of ${closure.paramCount} parameters`, at);
        // A closure of two parameters is a comparator over entries; Nextflow fails when it is read as (key, value).
        const entries = [...object].map(([k, v]) => new MapEntry(k, v));
        if (entries.length === 0) return null;
        const order: (a: MapEntry, b: MapEntry) => number =
          closure.paramCount === 2
            ? (a, b) => orderOf(interp.callClosure(closure, [a, b]), at)
            : (a, b) => naturalCompare(interp.callClosure(closure, [a]), interp.callClosure(closure, [b]), at);
        let best = entries[0]!;
        for (const entry of entries.slice(1)) {
          const o = order(entry, best);
          if (name === "max" ? o > 0 : o < 0) best = entry;
        }
        return best;
      }
      case "sum":
        // The real Nextflow fails on `sum` with a closure over a map (conformance case map-iteration).
        throw new UnsupportedFeature("`sum` on a map: Nextflow does not accept it. Sum the values instead, with `values().sum()` or `collect { k, v -> v }.sum()`", at);
    }
  }
  if (object instanceof Duration) {
    const result = durationMethod(object, name, args, at);
    if (result !== undefined) return result;
  }
  if (object instanceof MemoryUnit) {
    const result = memoryMethod(object, name, args, at);
    if (result !== undefined) return result;
  }
  if (object instanceof NfPath) {
    // `getName()` is the property `name`, and so on for the documented getters.
    if (/^get[A-Z]/.test(name) && args.length === 0) {
      const key = name.charAt(3).toLowerCase() + name.slice(4);
      if (["name", "baseName", "simpleName", "extension", "parent", "scheme"].includes(key)) return property(object, key, interp.virtualFs, at);
    }
    const result = pathMethod(object, name, args, interp.virtualFs, (closure, values) => interp.callClosure(closure, values), at);
    if (result !== undefined) return result;
  }
  if (isNum(object)) {
    const result = numberMethod(object, name, args, at);
    if (result !== undefined) return result;
  }
  throw new UnsupportedFeature(`The method \`${name}\` of a ${typeName(object)}`, at);
}
