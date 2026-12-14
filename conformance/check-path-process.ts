/** Independent comparison with native Nextflow; no recorded output is fabricated. */
import assert from "node:assert/strict";
import { cpSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync,rmSync,realpathSync } from "node:fs";
import { join,resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { run,type TaskExecutor } from "../packages/sim/dist/index.js";
import { runStation } from "../packages/stations/dist/index.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const fixture=join(root,"conformance/process-path"),dir=realpathSync(mkdtempSync(join(tmpdir(),"zeroemit-path-process-")));
const env={...process.env,NXF_AGENT_MODE:"false",NXF_ANSI_LOG:"false",ZEROEMIT_FAULTY_STATION:""};
const nextflow=process.env["NEXTFLOW"]??"nextflow";
function invoke(args:string[],cwd:string){
 const p=spawnSync(nextflow,args,{cwd,env,encoding:"utf8",timeout:180000});
 if(p.error)throw p.error;
 assert.equal(p.status,0,p.stdout+"\n"+p.stderr);
 return p.stdout;
}
const entries=(base:string)=>readdirSync(base,{recursive:true,encoding:"utf8"}).filter(f=>statSync(join(base,f)).isFile());
const files=Object.fromEntries(entries(fixture).filter(f=>f!=="main.nf").map(f=>[f,readFileSync(join(fixture,f),"utf8")]));
const script=readFileSync(join(fixture,"main.nf"),"utf8");
const executor:TaskExecutor=({script,files})=>{
 // Exact allowlist, not a shell parser; the real station implementation is reused.
 const match=/^station sieve --in ([A-Za-z0-9][A-Za-z0-9_.-]*) --out ([A-Za-z0-9][A-Za-z0-9_.-]*)$/.exec(script.trim());
 if(!match)return {kind:"unsupported",message:"Task command outside first lesson"};
 const output:Record<string,string>={},errors:string[]=[];
 const status=runStation(["sieve","--in",match[1]!,"--out",match[2]!],{
  readFile:p=>Object.hasOwn(files,p)?files[p]!:null,writeFile:(p,c)=>{output[p]=c;},stderr:l=>errors.push(l)
 });
 return status===0?{kind:"success",files:output}:{kind:"error",message:errors.join("\n")};
};
try{
 const pinned=readFileSync(join(root,".nextflow-version"),"utf8").trim();
 assert(invoke(["-v"],dir).includes("version "+pinned));
 cpSync(fixture,dir,{recursive:true});
 mkdirSync(join(dir,"bin"));
 const entry=resolve(root,"packages/stations/dist/main.js");
 const quote=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";
 writeFileSync(join(dir,"bin/station"),"#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(entry)+' "$@"\n',{mode:0o755});
 invoke(["lint","main.nf"],dir);
 const stdout=invoke(["-q","run","main.nf"],dir).trim().split(/\r?\n/).sort();
 const nativeFiles=entries(join(dir,"work")).filter(p=>p.endsWith("/treated.json")).map(p=>readFileSync(join(dir,"work",p),"utf8")).sort();
 assert.equal(nativeFiles.length,2);
 assert.deepEqual(stdout,["10","28"]);
 for(let seed=0;seed<20;seed++){
  const result=run(script,{files,seed,taskExecutor:executor});
  assert.equal(result.error,null,JSON.stringify(result.error));
  assert.deepEqual([...result.stdout].sort(),stdout);
  assert.deepEqual(result.producedFiles?.map(f=>f.content).sort(),nativeFiles);
 }
 console.log("Pinned Nextflow "+pinned+": 2 output files byte-identical across 20 simulated seeds; stdout "+stdout.join(", ")+". Native work paths and task scheduling are deliberately not compared.");
}finally{rmSync(dir,{recursive:true,force:true});}
