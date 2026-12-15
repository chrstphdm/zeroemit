/** Verify the failed lesson against actual Nextflow work files. */
import assert from "node:assert/strict";
import { readFileSync,writeFileSync,mkdtempSync,mkdirSync,readdirSync,lstatSync,rmSync,realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseLevel } from "../packages/levels/dist/index.js";
import { writeLevelFiles } from "../packages/levels/dist/node.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const p=parseLevel(readFileSync(join(root,"levels/act-04-the-stations/07-inspect-task-work.yaml"),"utf8"));
assert(p.ok);
const dir=realpathSync(mkdtempSync(join(tmpdir(),"zeroemit-task-diagnostics-")));
try{
 await writeLevelFiles(p.level,"starter",dir);
 mkdirSync(join(dir,"bin"));
 const quote=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";
 writeFileSync(join(dir,"bin/station"),"#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/main.js"))+' "$@"\n',{mode:0o755});
 const run=spawnSync(process.env["NEXTFLOW"]??"nextflow",["-q","run","main.nf"],{cwd:dir,env:{...process.env,NXF_AGENT_MODE:"false",NXF_ANSI_LOG:"false"},encoding:"utf8",timeout:180000});
 if(run.error)throw run.error;
 assert(run.status!==null&&run.status!==0,run.stdout+"\n"+run.stderr);
 const work=join(dir,"work");
 const paths=readdirSync(work,{recursive:true,encoding:"utf8"}).filter(f=>/^[^/]+\/[^/]+\/\.exitcode$/.test(f));
 const failing=paths.filter(f=>readFileSync(join(work,f),"utf8").trim()==="3");
 assert(failing.length>=1,"No failed native station task");
 for(const f of failing){
  const taskDir=join(work,f.split("/").slice(0,-1).join("/"));
  assert.equal(readFileSync(join(taskDir,".command.sh"),"utf8").split("\n").some(l=>l.trim()==="station sieve --in A01.json --out treated.json"),true);
  assert.equal(readFileSync(join(taskDir,".command.err"),"utf8").trim(),"station: cannot read 'A01.json'");
  assert.equal(readFileSync(join(taskDir,".command.out"),"utf8"),"");
  assert(lstatSync(join(taskDir,"A02.json")).isSymbolicLink()||lstatSync(join(taskDir,"A02.json")).isFile());
  assert(!readdirSync(taskDir).includes("treated.json"));
 }
 console.log("Native failing task: A02.json staged, command asks for A01.json, stderr matches, empty stdout, exit 3; no treated file.");

}finally{rmSync(dir,{recursive:true,force:true});}
