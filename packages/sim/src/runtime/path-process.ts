import type { ProcessNode, Expr, Stmt, Position } from "../ast/nodes.js";
import { Channel, type Network } from "./dataflow.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfPath, isMap, type Value } from "./values.js";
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
  /** Snapshot of the supported metadata map carried in this output tuple. */
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface TaskScheduleEvent {
  readonly process: string;
  readonly task: number;
  readonly phase: "start" | "finish" | "error";
  readonly active: number;
}
export interface TaskSchedule {
  readonly process:string;
  readonly maxForks:number|null;
  readonly events:TaskScheduleEvent[];
}
interface PathProcess {
  name: string;
  input: string;
  output: string;
  meta: string | null;
  maxForks: number | null;
  script: string[];
  interpolations: number;
}
const basename = (name: string): boolean => /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name);
function unsupported(p: ProcessNode): never {
  throw new UnsupportedFeature("Process forms other than a path or matching val/path tuple and one script string", p.pos);
}
function argsOf(e: Expr | undefined, name: string, count: number): Expr[] | undefined {
  if (e?.kind !== "call" || e.object !== null || e.method.kind !== "constant" || e.method.value !== name ||
      e.args.named.length !== 0 || e.args.positional.length !== count) return undefined;
  return e.args.positional;
}
function declaration(stmt: Stmt | undefined): Expr | undefined {
  return stmt?.kind === "expr" && stmt.labels.length === 0 ? stmt.expr : undefined;
}
function compile(p: ProcessNode): PathProcess {
  if (p.directives.length > 1 || p.inputs.length !== 1 || p.outputs.length !== 1 || p.when !== null ||
      p.stub !== null || p.type !== "script" || p.exec.statements.length !== 1) return unsupported(p);
  let maxForks:number|null=null;
  if(p.directives.length){
    const limit=argsOf(declaration(p.directives[0]),"maxForks",1)?.[0];
    if(limit?.kind!=="constant"||typeof limit.value!=="number"||!Number.isSafeInteger(limit.value)||limit.value<=0)return unsupported(p);
    maxForks=limit.value;
  }
  const inDecl=declaration(p.inputs[0]),outDecl=declaration(p.outputs[0]),body=p.exec.statements[0];
  const inTuple=argsOf(inDecl,"tuple",2),outTuple=argsOf(outDecl,"tuple",2);
  if(Boolean(inTuple)!==Boolean(outTuple))return unsupported(p);
  let meta:string|null=null;
  if(inTuple&&outTuple){
    const a=argsOf(inTuple[0],"val",1)?.[0],b=argsOf(outTuple[0],"val",1)?.[0];
    if(a?.kind!=="variable"||a.type!==null||b?.kind!=="variable"||a.name!==b.name)return unsupported(p);
    meta=a.name;
  }
  const input=argsOf(inTuple?inTuple[1]:inDecl,"path",1)?.[0],output=argsOf(outTuple?outTuple[1]:outDecl,"path",1)?.[0];
  if (input?.kind !== "variable" || input.type !== null || input.name===meta || output?.kind !== "constant" ||
      typeof output.value !== "string" || !basename(output.value) || body?.kind !== "expr" || body.labels.length) return unsupported(p);
  const expr = body.expr;
  if (expr.kind === "constant" && typeof expr.value === "string")
    return {name:p.name,input:input.name,output:output.value,meta,maxForks,script:[expr.value],interpolations:0};
  if (expr.kind === "gstring" && expr.values.every(v=>v.kind==="variable" && v.name===input.name))
    return {name:p.name,input:input.name,output:output.value,meta,maxForks,script:expr.strings,interpolations:expr.values.length};
  return unsupported(p);
}

/** Wire only the supported process subset. Native task hashes, timing and scheduling are not simulated here. */
export class PathProcesses {
  private readonly definitions = new Map<string, PathProcess>();
  private readonly invoked = new Set<string>();
  private task = 0;
  constructor(private readonly network: Network, private readonly fs: VirtualFs,
              private readonly execute: TaskExecutor, private readonly produced: ProducedFile[], private readonly schedules: TaskSchedule[]) {}
  add(p: ProcessNode): void { this.definitions.set(p.name, compile(p)); }
  has(name: string): boolean { return this.definitions.has(name); }
  call(name: string, args: Value[], at: Position): Channel {
    const p = this.definitions.get(name)!;
    if (args.length !== 1 || !(args[0] instanceof Channel))
      throw new UnsupportedFeature("Process calls without one queue channel", at);
    if (this.invoked.has(name)) throw new ScriptError("Process '" + name + "' has been already used", at);
    this.invoked.add(name);
    const node=this.network.node(name,at),out=this.network.channel(node);
    const schedule:TaskSchedule={process:name,maxForks:p.maxForks,events:[]};
    this.schedules.push(schedule);
    const pending:{value:Value;item:number}[]=[];
    let active=0,ended=false,closed=false;
    const complete=(value:Value,item:number,task:number)=>{
      let metadata:Record<string,string>|undefined;
      let metaValue:Value=null;
      let file:Value=value;
      if(p.meta!==null){
        if(!Array.isArray(value)||value.length!==2||!isMap(value[0]!))
          throw new UnsupportedFeature("Expected a two-element tuple with a metadata map and a path",at);
        const entries=[...value[0] as Map<unknown,unknown>];
        if(entries.some(([k,v])=>typeof k!=="string"||typeof v!=="string"))
          throw new UnsupportedFeature("Metadata maps with non-string keys or values",at);
        metadata=Object.fromEntries(entries) as Record<string,string>;
        metaValue=new Map(Object.entries(metadata));
        file=value[1]!;
      }
      if (!(file instanceof NfPath) || !basename(file.name) || file.name === p.output)
        throw new UnsupportedFeature("Process input without a safe staged file name distinct from output", at);
      let script = p.script[0] ?? "";
      for (let i=0;i<p.interpolations;i++) script += file.name + (p.script[i+1] ?? "");
      const response = this.execute({script,files:Object.freeze({[file.name]:this.fs.read(file)})});
      if (response.kind === "unsupported") throw new UnsupportedFeature(response.message,at);
      if (response.kind === "error") throw new ScriptError(response.message,at);
      if (!Object.hasOwn(response.files,p.output) || typeof response.files[p.output] !== "string")
        throw new ScriptError("Missing output file(s) '"+p.output+"' expected by process '"+name+"'",at);
      const content=response.files[p.output]!;
      const path=this.fs.resolve("work/sim/"+task+"/"+p.output);
      this.fs.writeNew(path,content);
      this.produced.push({path,content,input:file.path,process:name,...(metadata===undefined?{}:{metadata})});
      out.emit(p.meta===null?new NfPath(path):[metaValue,new NfPath(path)],[item]);
    };
    const closeIfDone=()=>{if(ended&&active===0&&pending.length===0&&!closed){closed=true;out.close();}};
    const admit=()=>{
      while(pending.length&&active<(p.maxForks??Infinity)){
        const {value,item}=pending.shift()!,task=++this.task;
        active++;
        schedule.events.push({process:name,task,phase:"start",active});
        this.network.deferTask(()=>{
          try{complete(value,item,task);}
          catch(error){active--;schedule.events.push({process:name,task,phase:"error",active});throw error;}
          active--;
          schedule.events.push({process:name,task,phase:"finish",active});
          admit();closeIfDone();
        });
      }
    };
    this.network.subscribe(args[0],{node,onNext:(_port,value,item)=>{pending.push({value,item});admit();},onComplete:()=>{ended=true;closeIfDone();}});
    return out;
  }
}
