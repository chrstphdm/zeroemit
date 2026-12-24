import type { ProcessNode, Expr, Stmt, Position } from "../ast/nodes.js";
import { Channel, ChannelOut, type Network } from "./dataflow.js";
import { ScriptError, SimulationError, UnsupportedFeature } from "./errors.js";
import { parseDirectives, type DirectiveValue, type Directives } from "./directives.js";
import { resolveTask, type EvaluateDirective, type ResolvedTask } from "./task-settings.js";
import { SIMULATED_TASK_MS } from "./scheduler.js";
import { MemoryUnit } from "./memory.js";
import type { ConfigScope } from "../config/parse.js";
import { NfPath, format, isMap, type Value } from "./values.js";
import { stagePaths, stagePattern } from "./path-staging.js";
import type { VirtualFs } from "./vfs.js";

/** A pure host capability, not a shell. Only task-local staged files are supplied. */
export interface TaskRequest {
  readonly script: string;
  readonly files: Readonly<Record<string, string>>;
  readonly resource?:string;
  readonly resourceMode?:"queue"|"value";
  readonly threshold?:number;
}
export type TaskResponse =
  | { readonly kind: "success"; readonly files: Readonly<Record<string, string>>; readonly exitCode?:number; readonly stdout?:string; readonly stderr?:string }
  | { readonly kind: "error"; readonly message: string; readonly exitCode?:number; readonly stdout?:string; readonly stderr?:string }
  | { readonly kind: "unsupported"; readonly message: string };
export type TaskExecutor = (request: TaskRequest) => TaskResponse;

/** An explicit failing exit from the task capability, distinct from a staging or output error. */
class TaskExitError extends ScriptError {}
export interface ProducedFile {
  readonly path: string;
  readonly content: string;
  /** A source path, a val label, or a display list for a multi-file input. */
  readonly input: string;
  /** Original paths in script order for a list input, including repetitions. */
  readonly inputPaths?: readonly string[];
  readonly process: string;
  readonly output?: string;
  readonly resource?: {readonly value:string;readonly item:number;readonly mode?:"queue"|"value"};
  readonly threshold?: {readonly value:number;readonly item:number};
  readonly item?:number;
  /** Snapshot of the supported metadata map carried in this output tuple. */
  readonly metadata?: Readonly<Record<string, string>>;
}

/** Snapshot of one observed virtual command. Not a native Nextflow work directory. */
export interface TaskDiagnostic {
 readonly task:number;
 readonly process:string;
 readonly directory:string;
 readonly input:string;
 readonly inputPaths?: readonly string[];
 readonly staged:readonly string[];
 readonly command:string;
 readonly exitCode:number|null;
 readonly stdout:string|null;
 readonly stderr:string|null;
 state:"success"|"error"|"unsupported";
 message?:string;
}
export interface TaskScheduleEvent {
  readonly process: string;
  readonly task: number;
  readonly phase: "start" | "finish" | "error";
  readonly active: number;
  /** Simulated time in ms, only with `infrastructure` (a game time, never a measure). */
  readonly time?: number;
}
export interface TaskSchedule {
  readonly process:string;
  readonly maxForks:number|null;
  /** The literal directives of the process (resources as bytes and milliseconds). */
  readonly directives:Readonly<Record<string,DirectiveValue>>;
  /** What each task runs with once the configuration and the closures are resolved (memory in bytes, time in milliseconds), by task number. */
  readonly taskSettings:Record<number,Readonly<Record<string,DirectiveValue>>>;
  readonly events:TaskScheduleEvent[];
}
interface PathProcess {
  name: string;
  input: string;
  inputKind: 'path'|'val';
  stageAs: string | null;
  resource: string|null;
  threshold: string|null;
  outputs: {name:string;label:string|null}[];
  meta: string | null;
  maxForks: number | null;
  directives: Readonly<Record<string, DirectiveValue>>;
  parsed: Directives;
  script: string[];
  interpolations: string[];
}
const basename = (name: string): boolean => /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name);
function unsupported(p: ProcessNode): never {
  throw new UnsupportedFeature("Process forms other than a path or matching val/path tuple and one script string and one unnamed or two named outputs", p.pos);
}
function argsOf(e: Expr | undefined, name: string, count: number): Expr[] | undefined {
  if (e?.kind !== "call" || e.object !== null || e.method.kind !== "constant" || e.method.value !== name ||
      e.args.named.length !== 0 || e.args.positional.length !== count) return undefined;
  return e.args.positional;
}
function declaration(stmt: Stmt | undefined): Expr | undefined {
  return stmt?.kind === "expr" && stmt.labels.length === 0 ? stmt.expr : undefined;
}
const TASK_FIELDS=["attempt","cpus","memory","time","process","index","queue","tag","maxRetries"];
function compile(p: ProcessNode): PathProcess {
  if ((p.inputs.length < 1 || p.inputs.length > 3) || (p.outputs.length < 1 || p.outputs.length > 2) || p.when !== null ||
      p.stub !== null || p.type !== "script" || p.exec.statements.length !== 1) return unsupported(p);
  const parsed=parseDirectives(p);
  const {maxForks,values:directives}=parsed;
  const inDecl=declaration(p.inputs[0]),body=p.exec.statements[0];
  const inTuple=argsOf(inDecl,"tuple",2);
  let meta:string|null=null;
  if(inTuple){
    const a=argsOf(inTuple[0],"val",1)?.[0];
    if(a?.kind!=="variable"||a.type!==null)return unsupported(p);
    meta=a.name;
  }
  let stageAs: string | null = null;
  let pathInput = argsOf(inTuple ? inTuple[1] : inDecl, "path", 1)?.[0];
  if (inDecl?.kind === "call" && inDecl.object === null && inDecl.method.kind === "constant" &&
      inDecl.method.value === "path" && inDecl.args.positional.length === 1 && inDecl.args.named.length === 1) {
    const option = inDecl.args.named[0]!;
    if (option.key.kind !== "constant" || option.key.value !== "stageAs") return unsupported(p);
    stageAs = stagePattern(option.value);
    pathInput = inDecl.args.positional[0];
  }
  const valInput=inTuple?undefined:argsOf(inDecl,"val",1)?.[0];
  const input=pathInput??valInput,inputKind=pathInput?"path" as const:"val" as const;
  const second=p.inputs.length>=2?argsOf(declaration(p.inputs[1]),"val",1)?.[0]:undefined;
  if(p.inputs.length>=2&&(inputKind!=="path"||second?.kind!=="variable"||second.type!==null||second.name===meta||second.name===(input?.kind==="variable"?input.name:null)))return unsupported(p);
  const resource=second?.kind==="variable"?second.name:null;
  const third=p.inputs.length===3?argsOf(declaration(p.inputs[2]),"val",1)?.[0]:undefined;
  if(p.inputs.length===3&&(third?.kind!=="variable"||third.type!==null||third.name===resource||third.name===meta||third.name===(input?.kind==="variable"?input.name:null)))return unsupported(p);
  const threshold=third?.kind==="variable"?third.name:null;
  if(input?.kind!=="variable"||input.type!==null||input.name===meta||body?.kind!=="expr"||body.labels.length)return unsupported(p);
  const outputs:PathProcess["outputs"]=[];
  for(const stmt of p.outputs){
    const decl=declaration(stmt);
    if(decl?.kind!=="call"||decl.object!==null||decl.method.kind!=="constant")return unsupported(p);
    const named=decl.args.named;
    let label:string|null=null;
    if(named.length){
      if(named.length!==1)return unsupported(p);
      const n=named[0]!;
      const value=n.value.kind==="variable"?n.value.name:n.value.kind==="constant"?n.value.value:null;
      if(n.key.kind!=="constant"||n.key.value!=="emit"||typeof value!=="string"||! /^[A-Za-z_][A-Za-z0-9_]*$/.test(value))return unsupported(p);
      label=value;
    }
    const positional=decl.args.positional;
    let output:Expr|undefined;
    if(meta!==null){
      if(decl.method.value!=="tuple"||positional.length!==2)return unsupported(p);
      const m=argsOf(positional[0],"val",1)?.[0];
      if(m?.kind!=="variable"||m.name!==meta)return unsupported(p);
      output=argsOf(positional[1],"path",1)?.[0];
    }else{
      if(decl.method.value!=="path"||positional.length!==1)return unsupported(p);
      output=positional[0];
    }
    if(output?.kind!=="constant"||typeof output.value!=="string"||!basename(output.value))return unsupported(p);
    const name=output.value;
    if(outputs.some(o=>o.name===name||(label!==null&&o.label===label)))return unsupported(p);
    outputs.push({name,label});
  }
  if(outputs.length===1?outputs[0]!.label!==null:outputs.some(o=>o.label===null))return unsupported(p);
  const expr = body.expr;
  if (expr.kind === "constant" && typeof expr.value === "string")
    return {name:p.name,input:input.name,inputKind,stageAs,resource,threshold,outputs,meta,maxForks,directives,parsed,script:[expr.value],interpolations:[]};
  const interpolation=(v:Expr):string|null=>{
    if(v.kind==="variable"&&(v.name===input.name||v.name===resource||v.name===threshold))return v.name;
    // `${task.cpus}`: a setting of the task (conformance cases config-process/task-*).
    if(v.kind==="property"&&!v.safe&&!v.spread&&v.object.kind==="variable"&&v.object.name==="task"&&v.property.kind==="constant"&&v.property.value!==undefined){
      const field=v.property.value;
      if(typeof field==="string"&&TASK_FIELDS.includes(field))return "task."+field;
      throw new UnsupportedFeature(field==="name"?"`task.name` in a script (it is null there in Nextflow, set only in an `exec:` block)":`\`task.${String(field)}\` in a script (the simulator reads ${TASK_FIELDS.join(", ")})`,v.pos);
    }
    return null;
  };
  if (expr.kind === "gstring" && expr.values.every(v=>interpolation(v)!==null))
    return {name:p.name,input:input.name,inputKind,stageAs,resource,threshold,outputs,meta,maxForks,directives,parsed,script:expr.strings,interpolations:expr.values.map(v=>interpolation(v)!)};
  return unsupported(p);
}

/** Wire only the supported process subset. Native task hashes, timing and scheduling are not simulated here. */
export class PathProcesses {
  private readonly definitions = new Map<string, PathProcess>();
  private readonly invoked = new Set<string>();
  private task = 0;
  constructor(private readonly network: Network, private readonly fs: VirtualFs,
              private readonly execute: TaskExecutor, private readonly produced: ProducedFile[], private readonly schedules: TaskSchedule[], private readonly diagnostics: TaskDiagnostic[],
              private readonly config: () => ConfigScope | null, private readonly evaluate: EvaluateDirective) {}
  add(p: ProcessNode): void { this.definitions.set(p.name, compile(p)); }
  has(name: string): boolean { return this.definitions.has(name); }
  call(name: string, args: Value[], at: Position): Channel | ChannelOut {
    const p = this.definitions.get(name)!;
    if (args.length !== (p.threshold!==null?3:p.resource!==null?2:1) || args.some(a=>!(a instanceof Channel)))
      throw new UnsupportedFeature("Process calls without the required channels", at);
    if (this.invoked.has(name)) throw new ScriptError("Process '" + name + "' has been already used", at);
    this.invoked.add(name);
    const channels=args as Channel[];
    if(channels[2]&&channels[2].mode!=="value")throw new UnsupportedFeature("Third val input requires a value channel",at);
    const allValues=channels.every(c=>c.mode==="value");
    const node=this.network.node(name,at),outs=p.outputs.map((_,i)=>this.network.channel(node,i,allValues?"value":"queue"));
    const schedule:TaskSchedule={process:name,maxForks:p.maxForks,directives:p.directives,taskSettings:{},events:[]};
    let taskIndex=0;
    this.schedules.push(schedule);
    type Pending={value:Value;item:number;index:number;attempt?:1|2;resource?:{value:Value;item:number};threshold?:{value:Value;item:number};need?:{cpus:number;memory:number;resolved:ResolvedTask}};
    const pending:Pending[]=[];
    let arrivals=0;
    const pool=this.network.scheduler.resources;
    const minimum = pool?.minimumTaskMemory ?? 0;
    const strategy = p.directives["errorStrategy"] ?? "terminate";
    if (minimum && strategy !== "terminate" && strategy !== "retry") {
      throw new UnsupportedFeature("A simulated memory failure with an error strategy other than terminate or retry", at);
    }
    let active=0,ended=false,closed=false;
    const complete=(value:Value,item:number,task:number,index:number,resource?:{value:Value;item:number},threshold?:{value:Value;item:number},early?:ResolvedTask)=>{
      let metadata:Record<string,string>|undefined;
      let file:Value=value;
      if(p.meta!==null){
        if(!Array.isArray(value)||value.length!==2||!isMap(value[0]!))
          throw new UnsupportedFeature("Expected a two-element tuple with a metadata map and a path",at);
        const entries=[...value[0] as Map<unknown,unknown>];
        if(entries.some(([k,v])=>typeof k!=="string"||typeof v!=="string"))
          throw new UnsupportedFeature("Metadata maps with non-string keys or values",at);
        metadata=Object.fromEntries(entries) as Record<string,string>;
        file=value[1]!;
      }
      const staged:Record<string,string>=Object.create(null),bindings:Record<string,string>=Object.create(null);
      let inputPath:string;
      let inputPaths: readonly string[] | undefined;
      let stagedNames: string[] = [];
      if(p.inputKind==="path"){
        if (p.meta !== null && Array.isArray(file)) throw new UnsupportedFeature("A list of files in a tuple path input", at);
        const entries = stagePaths(file, p.stageAs, name, at);
        for (const entry of entries) {
          if (!basename(entry.name) || p.outputs.some(output => output.name === entry.name)) {
            throw new UnsupportedFeature("Process input without a safe staged file name distinct from output",at);
          }
          staged[entry.name] = this.fs.read(entry.file);
        }
        stagedNames = entries.map(entry => entry.name);
        bindings[p.input] = stagedNames.join(" ");
        inputPaths = Array.isArray(file) ? entries.map(entry => entry.file.path) : undefined;
        inputPath = entries.length === 1 ? entries[0]!.file.path : format(file);
      }else{
        if(typeof file!=="string"||!basename(file))throw new UnsupportedFeature("Process val input must be a simple string",at);
        bindings[p.input]=file;inputPath="val:"+file;
      }
      let consumed:{value:string;item:number;mode:"queue"|"value"}|undefined;
      if(p.resource!==null){
        if(!resource||typeof resource.value!=="string"||!basename(resource.value))throw new UnsupportedFeature("Process resource val must be a simple string",at);
        bindings[p.resource]=resource.value;consumed={value:resource.value,item:resource.item,mode:channels[1]!.mode};
      }
      let sharedThreshold:{value:number;item:number}|undefined;
      if(p.threshold!==null){
        if(!threshold||typeof threshold.value!=="number"||!Number.isSafeInteger(threshold.value)||threshold.value<0)throw new UnsupportedFeature("Third val input must be a nonnegative integer",at);
        bindings[p.threshold]=String(threshold.value);sharedThreshold={value:threshold.value,item:threshold.item};
      }
      // What a directive closure sees as the inputs: the path as a path, the vals as they are.
      const inputValues:Record<string,Value>={[p.input]:file};
      if(p.resource!==null)inputValues[p.resource]=resource!.value;
      if(p.threshold!==null)inputValues[p.threshold]=threshold!.value;
      if(p.meta!==null)inputValues[p.meta]=new Map(Object.entries(metadata!));
      const resolved=early??resolveTask({process:name,directives:p.parsed,config:this.config(),evaluate:this.evaluate},index,inputValues);
      schedule.taskSettings[task]=resolved.settings;
      for(const field of TASK_FIELDS)if(p.interpolations.includes("task."+field))bindings["task."+field]=format(resolved.task.get(field)??null);
      let script=p.script[0]??"";
      for(const [i,name] of p.interpolations.entries())script+=bindings[name]!+(p.script[i+1]??"");
      const response=this.execute({script,files:Object.freeze(staged),...(consumed?{resource:consumed.value,resourceMode:consumed.mode}:{}),...(sharedThreshold?{threshold:sharedThreshold.value}:{})});
      const diagnostic:TaskDiagnostic={task,process:name,directory:"work/sim/"+task,input:inputPath,...(inputPaths ? { inputPaths } : {}),staged:[...new Set(stagedNames)],command:script.trim()+"\n",
        exitCode:response.kind==="unsupported"?null:response.exitCode??null,
        stdout:response.kind==="unsupported"?null:response.stdout??null,
        stderr:response.kind==="unsupported"?null:response.stderr??null,
        state:response.kind==="unsupported"?"unsupported":"error"};
      this.diagnostics.push(diagnostic);
      try {
      if (response.kind === "unsupported") throw new UnsupportedFeature(response.message,at);
      if (response.kind === "error") {
        if (response.exitCode) throw new TaskExitError(response.message, at);
        throw new ScriptError(response.message, at);
      }
      const files=p.outputs.map(o=>{
        if(!Object.hasOwn(response.files,o.name)||typeof response.files[o.name]!=="string")
          throw new ScriptError("Missing output file(s) '"+o.name+"' expected by process '"+name+"'",at);
        return {output:o,path:this.fs.resolve("work/sim/"+task+"/"+o.name),content:response.files[o.name]!};
      });
      // Validate every declared file and every destination before publishing either channel.
      this.fs.writeBatchNew(files.map(f=>({path:f.path,content:f.content})));
      for(const [index,f] of files.entries()){
        const value=new NfPath(f.path);
        const emitted=outs[index]!.emit(p.meta===null?value:[new Map(Object.entries(metadata!)),value],[item,...(consumed?[consumed.item]:[]),...(sharedThreshold?[sharedThreshold.item]:[])]);
        this.produced.push({path:f.path,content:f.content,input:inputPath,...(inputPaths ? { inputPaths } : {}),process:name,item:emitted,...(consumed?{resource:consumed}:{}),...(sharedThreshold?{threshold:sharedThreshold}:{}),...(f.output.label===null?{}:{output:f.output.label}),...(metadata===undefined?{}:{metadata:{...metadata}})});
      }
      diagnostic.state="success";
      } catch(error) {
        diagnostic.message=error instanceof Error?error.message:String(error);
        throw error;
      }
    };
    const closeIfDone=()=>{if(ended&&active===0&&pending.length===0&&!closed){closed=true;for(const out of outs)out.close();}};
    const admit=()=>{
      while(pending.length&&active<(p.maxForks??Infinity)){
        const {value,item,resource,threshold,index:arrival}=pending.shift()!,task=++this.task,index=(taskIndex=arrival);
        active++;
        schedule.events.push({process:name,task,phase:"start",active});
        this.network.deferTask(()=>{
          try{complete(value,item,task,index,resource,threshold);}
          catch(error){active--;schedule.events.push({process:name,task,phase:"error",active});throw error;}
          active--;
          schedule.events.push({process:name,task,phase:"finish",active});
          admit();closeIfDone();
        });
      }
    };
    // With `infrastructure` (ADR 0029): a task starts when the shared pool has the CPUs and the memory it asks for;
    // the first task that fits goes first, the others wait; the end comes after a simulated duration.
    const needOf=(entry:Pending):NonNullable<Pending["need"]>=>{
      if(entry.need)return entry.need;
      const file=p.meta!==null&&Array.isArray(entry.value)?entry.value[1]??null:entry.value;
      const inputValues:Record<string,Value>={[p.input]:file};
      if(p.resource!==null&&entry.resource)inputValues[p.resource]=entry.resource.value;
      if(p.threshold!==null&&entry.threshold)inputValues[p.threshold]=entry.threshold.value;
      if(p.meta!==null&&Array.isArray(entry.value)&&isMap(entry.value[0]!))inputValues[p.meta]=entry.value[0];
      const resolved=resolveTask({process:name,directives:p.parsed,config:this.config(),evaluate:this.evaluate},
        entry.index, inputValues, minimum ? entry.attempt ?? 1 : undefined);
      if (minimum && strategy === "retry" && resolved.settings["maxRetries"] !== 1) {
        throw new UnsupportedFeature("Simulated retry with maxRetries other than 1", at);
      }
      const cpus=typeof resolved.settings["cpus"]==="number"?resolved.settings["cpus"]:1;
      const memory=typeof resolved.settings["memory"]==="number"?resolved.settings["memory"]:0;
      const task=name+" ("+(typeof resolved.settings["tag"]==="string"?resolved.settings["tag"]:entry.index)+")";
      if (pool!.model === "slurm" && (cpus > pool!.cpus || memory > pool!.memory)) {
        const demand = cpus > pool!.cpus
          ? `${cpus} CPUs, capacity ${pool!.cpus} CPUs`
          : `${new MemoryUnit(memory).text()} memory, capacity ${new MemoryUnit(pool!.memory).text()}`;
        throw new SimulationError(`Task ${task} exceeds the simulated SLURM queue capacity (${demand}).`, at);
      }
      if(cpus>pool!.cpus)throw new ScriptError("Error executing process > '"+task+"'\n\nCaused by:\n  Task requirement exceeds available CPUs -- req: "+cpus+"; avail: "+pool!.cpus+"\nThe workstation of this level has "+pool!.cpus+" CPUs: lower `cpus` in the process or in `nextflow.config`.",at);
      if(memory>pool!.memory)throw new ScriptError("Error executing process > '"+task+"'\n\nCaused by:\n  Task requirement exceeds available memory -- req: "+new MemoryUnit(memory).text()+"; avail: "+new MemoryUnit(pool!.memory).text()+"\nThe workstation of this level has "+new MemoryUnit(pool!.memory).text()+": lower `memory` in the process or in `nextflow.config`.",at);
      return entry.need={cpus,memory,resolved};
    };
    const admitResources=()=>{
      for(let i=0;i<pending.length&&active<(p.maxForks??Infinity);){
        const entry=pending[i]!,need=needOf(entry);
        if(!pool!.fits(need.cpus,need.memory)){i++;continue;}
        pending.splice(i,1);
        const task=++this.task;
        taskIndex=entry.index;
        pool!.acquire(need.cpus,need.memory);
        active++;
        schedule.events.push({process:name,task,phase:"start",active,time:this.network.scheduler.now});
        const settle=(phase:"finish"|"error")=>{active--;pool!.release(need.cpus,need.memory);schedule.events.push({process:name,task,phase,active,time:this.network.scheduler.now});};
        this.network.deferTask(()=>{
          const shortfall = need.memory < minimum;
          try {
            if (shortfall) {
              // No command, files, diagnostic or exit code are invented for a game constraint.
              schedule.taskSettings[task] = need.resolved.settings;
              throw new SimulationError(`Simulated SLURM task ${name} requested ${new MemoryUnit(need.memory).text()} but needs ${new MemoryUnit(minimum).text()}.`, at);
            }
            complete(entry.value,entry.item,task,entry.index,entry.resource,entry.threshold,need.resolved);
          } catch (error) {
            settle("error");
            if (!minimum || strategy !== "retry" || entry.attempt === 2 || !(shortfall || error instanceof TaskExitError)) throw error;
            // Keep the same input lineage and task.index, but re-evaluate all
            // dynamic directives before competing for the released resources.
            entry.attempt = 2;
            delete entry.need;
            pending.push(entry);
            pool!.wake();
            return;
          }
          settle("finish");
          pool!.wake();
        },SIMULATED_TASK_MS);
      }
    };
    if(pool)pool.onRelease(()=>{admitResources();closeIfDone();});
    type Input={value:Value;item:number};
    const queues:Input[][]=channels.map(()=>[]),done=channels.map(()=>false);
    const values:(Input|undefined)[]=channels.map(()=>undefined);
    let singleFired=false;
    const pair=()=>{
      while(!singleFired&&channels.every((c,i)=>c.mode==="value"?values[i]!==undefined:queues[i]!.length>0)){
        const inputs=channels.map((c,i)=>c.mode==="value"?values[i]!:queues[i]!.shift()!);
        // A bare path cannot satisfy a val/path tuple. Fail before scheduling a task.
        if (p.meta !== null && inputs[0]!.value instanceof NfPath) {
          throw new ScriptError("Input tuple does not match tuple declaration in process `" + name +
            "` -- offending value: " + inputs[0]!.value.path, at);
        }
        // Directive closures can observe task-local path values. Reject combinations
        // whose staged names / cardinality the closure evaluator cannot represent.
        if (p.inputKind === "path" && (p.stageAs !== null || (p.meta === null && Array.isArray(inputs[0]!.value))) &&
            Object.keys(p.parsed.dynamic).length) {
          throw new UnsupportedFeature("Dynamic directives with a list or a renamed path input", at);
        }
        pending.push({index:++arrivals,...inputs[0]!,...(inputs[1]?{resource:inputs[1]}:{}),...(inputs[2]?{threshold:inputs[2]}:{})});
        if(allValues)singleFired=true;
      }
      if(done.every(Boolean))ended=true;
      if(pool)admitResources();else admit();
      closeIfDone();
    };
    const operator={node,onNext:(port:number,value:Value,item:number)=>{
      if(channels[port]!.mode==="value"){
        if(values[port]!==undefined)throw new ScriptError("Value channel assigned twice",at);
        values[port]={value,item};
      }else queues[port]!.push({value,item});
      pair();
    },onComplete:(port:number)=>{done[port]=true;pair();}};
    channels.forEach((arg,port)=>this.network.subscribe(arg,operator,port));
    return p.outputs.length===1?outs[0]!:new ChannelOut(new Map(p.outputs.map((o,i)=>[o.label!,outs[i]!])));
  }
}
