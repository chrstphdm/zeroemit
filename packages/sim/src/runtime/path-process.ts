import type { ProcessNode, Expr, Stmt, Position } from "../ast/nodes.js";
import { Channel, simpleOperator, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfPath, type Value } from "./values.js";
import type { VirtualFs } from "./vfs.js";

/** A pure host capability, not a shell. Only task-local staged files are supplied. */
export interface TaskRequest {
  readonly script: string;
  readonly files: Readonly<Record<string, string>>;
}
export type TaskResponse =
  | { readonly kind: "success"; readonly files: Readonly<Record<string, string>> }
  | { readonly kind: "error"; readonly message: string }
  | { readonly kind: "unsupported"; readonly message: string };
export type TaskExecutor = (request: TaskRequest) => TaskResponse;
export interface ProducedFile {
  readonly path: string;
  readonly content: string;
  readonly input: string;
  readonly process: string;
}

interface PathProcess {
  name: string;
  input: string;
  output: string;
  script: string[];
  interpolations: number;
}
const basename = (name: string): boolean => /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name);
function unsupported(p: ProcessNode): never {
  throw new UnsupportedFeature("Process forms other than one path input, one literal path output and one script string", p.pos);
}
function pathArg(stmt: Stmt | undefined): Expr | undefined {
  if (stmt?.kind !== "expr" || stmt.labels.length !== 0) return undefined;
  const e = stmt.expr;
  if (e.kind !== "call" || e.object !== null || e.method.kind !== "constant" || e.method.value !== "path" ||
      e.args.named.length !== 0 || e.args.positional.length !== 1) return undefined;
  return e.args.positional[0];
}
function compile(p: ProcessNode): PathProcess {
  if (p.directives.length || p.inputs.length !== 1 || p.outputs.length !== 1 || p.when !== null ||
      p.stub !== null || p.type !== "script" || p.exec.statements.length !== 1) return unsupported(p);
  const input = pathArg(p.inputs[0]), output = pathArg(p.outputs[0]), body = p.exec.statements[0];
  if (input?.kind !== "variable" || input.type !== null || output?.kind !== "constant" ||
      typeof output.value !== "string" || !basename(output.value) || body?.kind !== "expr" || body.labels.length) return unsupported(p);
  const expr = body.expr;
  if (expr.kind === "constant" && typeof expr.value === "string")
    return {name:p.name,input:input.name,output:output.value,script:[expr.value],interpolations:0};
  if (expr.kind === "gstring" && expr.values.every(v=>v.kind==="variable" && v.name===input.name))
    return {name:p.name,input:input.name,output:output.value,script:expr.strings,interpolations:expr.values.length};
  return unsupported(p);
}

/** Wire only the supported process subset. Native task hashes, timing and scheduling are not simulated here. */
export class PathProcesses {
  private readonly definitions = new Map<string, PathProcess>();
  private readonly invoked = new Set<string>();
  private task = 0;
  constructor(private readonly network: Network, private readonly fs: VirtualFs,
              private readonly execute: TaskExecutor, private readonly produced: ProducedFile[]) {}
  add(p: ProcessNode): void { this.definitions.set(p.name, compile(p)); }
  has(name: string): boolean { return this.definitions.has(name); }
  call(name: string, args: Value[], at: Position): Channel {
    const p = this.definitions.get(name)!;
    if (args.length !== 1 || !(args[0] instanceof Channel))
      throw new UnsupportedFeature("Process calls without one queue channel", at);
    if (this.invoked.has(name)) throw new ScriptError("Process '" + name + "' has been already used", at);
    this.invoked.add(name);
    return simpleOperator(this.network, args[0], name, at, (value, item, out) => {
      if (!(value instanceof NfPath) || !basename(value.name) || value.name === p.output)
        throw new UnsupportedFeature("Process input without a safe staged file name distinct from output", at);
      let script = p.script[0] ?? "";
      for (let i=0;i<p.interpolations;i++) script += value.name + (p.script[i+1] ?? "");
      const response = this.execute({script,files:Object.freeze({[value.name]:this.fs.read(value)})});
      if (response.kind === "unsupported") throw new UnsupportedFeature(response.message,at);
      if (response.kind === "error") throw new ScriptError(response.message,at);
      if (!Object.hasOwn(response.files,p.output) || typeof response.files[p.output] !== "string")
        throw new ScriptError("Missing output file(s) '"+p.output+"' expected by process '"+name+"'",at);
      const content=response.files[p.output]!;
      const path=this.fs.resolve("work/sim/"+(++this.task)+"/"+p.output);
      this.fs.writeNew(path,content);
      this.produced.push({path,content,input:value.path,process:name});
      out.emit(new NfPath(path),[item]);
    });
  }
}
