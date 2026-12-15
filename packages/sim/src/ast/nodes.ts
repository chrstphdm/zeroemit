/**
 * Abstract syntax tree of a Nextflow script, as built by `build.ts`.
 *
 * It mirrors the Groovy AST that Nextflow's `ScriptAstBuilder` produces
 * (same node boundaries, same positions), so that checks ported from
 * Nextflow give the same diagnostics. Positions are 1-based.
 */

export interface Position {
  line: number;
  column: number;
}

interface Base {
  pos: Position;
}

// -- types ------------------------------------------------------------------

/** A type annotation, kept as written (`Integer`, `List<String>`, `java.nio.file.Path`). */
export interface TypeRef extends Base {
  name: string;
  args: TypeRef[];
  nullable: boolean;
}

// -- expressions --------------------------------------------------------------

export interface VariableExpr extends Base {
  kind: "variable";
  name: string;
  type: TypeRef | null;
  /** Number of enclosing parentheses, as `INSIDE_PARENTHESES_LEVEL`. */
  parens: number;
}

export interface ConstantExpr extends Base {
  kind: "constant";
  value: string | number | boolean | null;
  /** Source text of a number or string literal. */
  verbatim?: string;
  parens: number;
}

export interface GStringExpr extends Base {
  kind: "gstring";
  /** strings[i] comes before values[i]; the last string is absent when the text ends with a value. */
  strings: string[];
  values: Expr[];
  verbatim: string;
  parens: number;
}

export interface PropertyExpr extends Base {
  kind: "property";
  object: Expr;
  property: Expr;
  safe: boolean;
  spread: boolean;
  parens: number;
}

export interface Arguments extends Base {
  /** Named arguments (`header: true`), first as in Groovy's NamedArgumentListExpression. */
  named: MapEntryExpr[];
  positional: Expr[];
}

export interface MethodCallExpr extends Base {
  kind: "call";
  /** Null for an implicit-this call such as `println(x)`. */
  object: Expr | null;
  /** The method name, as a constant; any other expression for `"$name"()`. */
  method: Expr;
  args: Arguments;
  safe: boolean;
  spread: boolean;
  parens: number;
}

export interface IndexExpr extends Base {
  kind: "index";
  object: Expr;
  index: Expr;
  parens: number;
}

export interface BinaryExpr extends Base {
  kind: "binary";
  op: string;
  left: Expr;
  right: Expr;
  parens: number;
}

export interface UnaryExpr extends Base {
  kind: "unary";
  op: "-" | "+" | "!" | "~";
  operand: Expr;
  parens: number;
}

export interface TernaryExpr extends Base {
  kind: "ternary";
  condition: Expr;
  then: Expr;
  otherwise: Expr;
  parens: number;
}

export interface ElvisExpr extends Base {
  kind: "elvis";
  value: Expr;
  otherwise: Expr;
  parens: number;
}

export interface RangeExpr extends Base {
  kind: "range";
  from: Expr;
  to: Expr;
  inclusive: boolean;
  parens: number;
}

export interface CastExpr extends Base {
  kind: "cast";
  type: TypeRef;
  expr: Expr;
  parens: number;
}

export interface InstanceOfExpr extends Base {
  kind: "instanceof";
  expr: Expr;
  type: TypeRef;
  negated: boolean;
  parens: number;
}

export interface ClosureExpr extends Base {
  kind: "closure";
  /** Empty when no parameter is declared: the closure then has the implicit `it`. */
  params: Parameter[];
  body: BlockStmt;
  parens: number;
}

export interface ListExpr extends Base {
  kind: "list";
  items: Expr[];
  parens: number;
}

export interface MapEntryExpr extends Base {
  kind: "mapEntry";
  key: Expr;
  value: Expr;
  parens: number;
}

export interface MapExpr extends Base {
  kind: "map";
  entries: MapEntryExpr[];
  parens: number;
}

export interface NewExpr extends Base {
  kind: "new";
  type: TypeRef;
  args: Arguments;
  parens: number;
}

/** A target list of a multiple assignment `(a, b) = ...`. */
export interface TupleExpr extends Base {
  kind: "tuple";
  items: VariableExpr[];
  parens: number;
}

export type Expr =
  | VariableExpr
  | ConstantExpr
  | GStringExpr
  | PropertyExpr
  | MethodCallExpr
  | IndexExpr
  | BinaryExpr
  | UnaryExpr
  | TernaryExpr
  | ElvisExpr
  | RangeExpr
  | CastExpr
  | InstanceOfExpr
  | ClosureExpr
  | ListExpr
  | MapEntryExpr
  | MapExpr
  | NewExpr
  | TupleExpr;

export interface Parameter extends Base {
  name: string;
  type: TypeRef | null;
  defaultValue: Expr | null;
}

// -- statements ---------------------------------------------------------------

export interface BlockStmt extends Base {
  kind: "block";
  statements: Stmt[];
  /** True when the block opens a variable scope (Groovy: a non-null VariableScope). */
  scoped: boolean;
}

export interface ExprStmt extends Base {
  kind: "expr";
  expr: Expr;
  /** Statement labels, as in `small: n < 5` inside `branch { }`. */
  labels: string[];
}

export interface DeclarationStmt extends Base {
  kind: "declaration";
  targets: VariableExpr[];
  /** True for `def (a, b) = ...`. */
  multiple: boolean;
  init: Expr | null;
}

export interface AssignmentStmt extends Base {
  kind: "assignment";
  op: string;
  target: Expr;
  source: Expr;
}

export interface IfStmt extends Base {
  kind: "if";
  condition: Expr;
  then: Stmt;
  otherwise: Stmt | null;
}

export interface ReturnStmt extends Base {
  kind: "return";
  expr: Expr | null;
}

export interface ThrowStmt extends Base {
  kind: "throw";
  expr: Expr;
}

export interface AssertStmt extends Base {
  kind: "assert";
  condition: Expr;
  message: Expr | null;
  /** The text of the statement as written, from `assert` to the end of the condition: the first line of a failure. */
  source: string | null;
}

export interface TryCatchStmt extends Base {
  kind: "try";
  body: Stmt;
  catches: { param: Parameter; body: Stmt; pos: Position }[];
}

export interface EmptyStmt extends Base {
  kind: "empty";
}

export type Stmt =
  | BlockStmt
  | ExprStmt
  | DeclarationStmt
  | AssignmentStmt
  | IfStmt
  | ReturnStmt
  | ThrowStmt
  | AssertStmt
  | TryCatchStmt
  | EmptyStmt;

// -- script declarations ------------------------------------------------------

export interface IncludeEntry extends Base {
  name: string;
  alias: string | null;
}

export interface IncludeNode extends Base {
  kind: "include";
  source: string;
  entries: IncludeEntry[];
}

/** Legacy `params.x = value`. */
export interface ParamV1Node extends Base {
  kind: "paramV1";
  target: Expr;
  value: Expr;
}

export interface ParamsBlockNode extends Base {
  kind: "params";
  params: Parameter[];
}

/** A legacy (untyped) process: the only process form of the simulator. */
export interface ProcessNode extends Base {
  kind: "process";
  name: string;
  directives: Stmt[];
  inputs: Stmt[];
  outputs: Stmt[];
  when: Expr | null;
  type: "script" | "shell" | "exec";
  exec: BlockStmt;
  stub: BlockStmt | null;
}

export interface WorkflowNode extends Base {
  kind: "workflow";
  /** Null for the entry workflow, and for top-level statements gathered as a workflow. */
  name: string | null;
  entry: boolean;
  takes: Parameter[];
  main: Stmt;
  emits: Stmt[];
  publishers: Stmt[];
  onComplete: Stmt | null;
  onError: Stmt | null;
}

export interface FunctionNode extends Base {
  kind: "function";
  name: string;
  params: Parameter[];
  returnType: TypeRef | null;
  body: BlockStmt;
}

export interface OutputNode extends Base {
  name: string;
  type: TypeRef | null;
  body: BlockStmt;
}

export interface OutputBlockNode extends Base {
  kind: "output";
  outputs: OutputNode[];
}

/**
 * A declaration the grammar accepts but the simulator does not run (record,
 * enum, agent, feature flag, invalid declaration). Its name is still known,
 * so that references to it are not reported as undefined.
 */
export interface OpaqueNode extends Base {
  kind: "opaque";
  what: "record" | "enum" | "agent" | "featureFlag" | "invalid";
  name: string | null;
}

export type Declaration =
  | IncludeNode
  | ParamV1Node
  | ParamsBlockNode
  | ProcessNode
  | WorkflowNode
  | FunctionNode
  | OutputBlockNode
  | OpaqueNode;

export interface ScriptNode {
  includes: IncludeNode[];
  paramsV1: ParamV1Node[];
  params: ParamsBlockNode | null;
  workflows: WorkflowNode[];
  processes: ProcessNode[];
  functions: FunctionNode[];
  outputs: OutputBlockNode | null;
  opaque: OpaqueNode[];
  entry: WorkflowNode | null;
}
