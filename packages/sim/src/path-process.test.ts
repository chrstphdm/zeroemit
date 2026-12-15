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
