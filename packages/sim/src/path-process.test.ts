import { describe, expect, it } from "vitest";
import { run, type TaskExecutor } from "./index.js";

const script = 'process UPPER {\n input:\n path source\n output:\n path "result.txt"\n script:\n """uppercase \${source} result.txt"""\n}\nworkflow {\n inputs = channel.fromPath("inputs/*.txt")\n UPPER(inputs).view { f -> f.text }\n}\n';
const files = {"inputs/a.txt":"alpha","inputs/b.txt":"beta"};
const executor: TaskExecutor = ({script,files})=>{
  const match=/^uppercase ([A-Za-z0-9_.-]+) result\.txt$/.exec(script.trim());
  if(!match||!Object.hasOwn(files,match[1]!))return {kind:"unsupported",message:"Unknown task script"};
  expect(Object.keys(files)).toEqual([match[1]]);
  return {kind:"success",files:{"result.txt":files[match[1]!]!.toUpperCase()}};
};
describe("single path process, opt-in virtual task capability",()=>{
 it("runs each received file independently, with real output paths and trace parents",()=>{
  for(let seed=0;seed<20;seed++){
   const result=run(script,{files,seed,taskExecutor:executor});
   expect(result.error).toBeNull();
   expect(result.status).toBe("success");
   expect([...result.stdout].sort()).toEqual(["ALPHA","BETA"]);
   const produced=result.producedFiles!;
   expect(produced.map(f=>f.content).sort()).toEqual(["ALPHA","BETA"]);
   expect(new Set(produced.map(f=>f.path)).size).toBe(2);
   expect(produced.map(f=>f.input).sort()).toEqual(["/launch/inputs/a.txt","/launch/inputs/b.txt"]);
   const node=result.trace.graph.nodes.find(n=>n.kind==="UPPER")!;
   const emits=result.trace.events.filter(e=>e.type==="emit"&&e.node===node.id);
   expect(emits).toHaveLength(2);
   for(const e of emits)if(e.type==="emit")expect(e.parents).toHaveLength(1);
  }
  expect(files).toEqual({"inputs/a.txt":"alpha","inputs/b.txt":"beta"});
 });
 it("does not run without the host capability",()=>{
  const result=run(script,{files});
  expect(result.error?.kind).toBe("unsupported");
  expect(result.producedFiles).toBeUndefined();
 });
 it("does not create outputs just because a process is declared or the input is empty",()=>{
  const absent=run(script.replace(" UPPER(inputs).view { f -> f.text }"," inputs.view { f -> f.name }"),{files,taskExecutor:executor});
  expect(absent.status).toBe("success");expect(absent.producedFiles).toEqual([]);
  const empty=run(script,{files:{},taskExecutor:executor});
  expect(empty.status).toBe("success");expect(empty.producedFiles).toEqual([]);
 });
 it("requires the actual declared output and refuses unsupported commands",()=>{
  const missing=run(script,{files,taskExecutor:()=>({kind:"success",files:{"wrong.txt":"x"}})});
  expect(missing.error?.kind).toBe("script");expect(missing.error?.message).toContain("Missing output");expect(missing.producedFiles).toEqual([]);
  const failed=run(script,{files,taskExecutor:()=>({kind:"error",message:"Tool failed"})});
  expect(failed.error?.message).toBe("Tool failed");expect(failed.producedFiles).toEqual([]);
  const unsafe=run(script.replace("uppercase ","unavailable "),{files,taskExecutor:executor});
  expect(unsafe.error?.kind).toBe("unsupported");expect(unsafe.producedFiles).toEqual([]);
 });
 it("rejects broader process forms and collisions rather than guessing",()=>{
  const wildcard=run(script.replace('"result.txt"','"*.txt"'),{files,taskExecutor:executor});
  expect(wildcard.error?.kind).toBe("unsupported");
  const overwritten=run(script,{files:{...files,"work/sim/1/result.txt":"preexisting","work/sim/2/result.txt":"preexisting"},taskExecutor:executor});
  expect(overwritten.error?.kind).toBe("script");expect(overwritten.producedFiles).toEqual([]);
 });
});

describe("literal process directives",()=>{
 const withDirectives=(lines:string)=>script.replace("process UPPER {\n",`process UPPER {\n ${lines}\n`);
 it("keeps them on the schedule, resources in bytes and milliseconds, the last write winning",()=>{
  const result=run(withDirectives("tag 'upper'\n label 'small'\n cpus 1\n cpus 2\n memory '4 GB'\n time '1h'\n queue 'long'\n clusterOptions '--x'\n maxRetries 3\n errorStrategy 'retry'\n maxForks 2"),{files,taskExecutor:executor});
  expect(result.error).toBeNull();
  expect(result.taskSchedules![0]).toMatchObject({maxForks:2,directives:{tag:"upper",label:"small",cpus:2,memory:4*1024**3,time:3_600_000,queue:"long",clusterOptions:"--x",maxRetries:3,errorStrategy:"retry",maxForks:2}});
  expect([...result.stdout].sort()).toEqual(["ALPHA","BETA"]);
 });
 it("reads a number as bytes or milliseconds, and units of other spellings",()=>{
  const result=run(withDirectives("memory 1024\n time '30 min'"),{files,taskExecutor:executor});
  expect(result.taskSchedules![0]!.directives).toMatchObject({memory:1024,time:1_800_000});
 });
 it("reads an error strategy whatever its case, and keeps it in lower case",()=>{
  const result=run(withDirectives("errorStrategy 'Retry'"),{files,taskExecutor:executor});
  expect(result.error).toBeNull();
  expect(result.taskSchedules![0]!.directives).toMatchObject({errorStrategy:"retry"});
 });
 it("fails like Nextflow on a bad label or error strategy",()=>{
  expect(run(withDirectives("label 'a b'"),{files,taskExecutor:executor}).error).toMatchObject({kind:"script",message:expect.stringContaining("Not a valid process label: a b")});
  expect(run(withDirectives("errorStrategy 'foo'"),{files,taskExecutor:executor}).error).toMatchObject({kind:"script",message:"Unknown error strategy 'foo' ― Available strategies are: terminate,finish,ignore,retry"});
 });
 it.each([
  ["container","container 'ubuntu'","`container`"],
  ["publishDir","publishDir 'out'","`publishDir`"],
  ["a text for cpus","cpus 'a'","`cpus`"],
  ["a bad memory","memory 'abc'","`memory`"],
  ["half a byte","memory '0.5 B'","`memory`"],
  ["a bad time","time 'x'","`time`"],
  ["a negative maxRetries","maxRetries -1","`maxRetries`"],
  ["a number for queue","queue 1","`queue`"],
  ["a closure on a directive it does not read","errorStrategy { 'retry' }","`errorStrategy`"],
 ])("refuses %s with a message that guides",(_name,line,needle)=>{
  const error=run(withDirectives(line),{files,taskExecutor:executor}).error;
  expect(error?.kind).toBe("unsupported");expect(error?.message).toContain(needle);
 });
});

