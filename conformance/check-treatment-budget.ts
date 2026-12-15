/** Exercise independent alternatives with the pinned native Nextflow.
 * The simulator checks trace provenance separately. */
import assert from "node:assert/strict";
import { readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseLevel } from "../packages/levels/dist/index.js";
import { writeLevelFiles } from "../packages/levels/dist/node.js";
import { nativeTreatmentBudget } from "./native-treatment-budget.ts";
const root=fileURLToPath(new URL("../",import.meta.url));
const p=parseLevel(readFileSync(join(root,"levels/act-04-the-stations/08-choose-treatment.yaml"),"utf8"));
assert(p.ok);
const line="DIGEST(oil).view { meta, _f -> meta.id }";
for(const [kind,cost,remaining,residues,ok] of [["starter",45,16,146,false],["separator",7,77,143,true],["boom",7,81,139,true]] as const){
 const dir=realpathSync(mkdtempSync(join(tmpdir(),"zeroemit-budget-")));
 try{
  await writeLevelFiles(p.level,kind==="starter"?"starter":"solution",dir);
  if(kind!=="starter"){
   const path=join(dir,"main.nf"),source=readFileSync(path,"utf8");
   assert.equal(source.split(line).length,2,"Expected exactly one canonical treatment line");
   const replacement=kind==="separator"?"separated = SEPARATE(oil)\n    separated.treated.view { meta, _f -> meta.id }":"booms = BRAID(channel.of('hair_boom')).map { f -> new groovy.json.JsonSlurper().parseText(f.text) }.flatten()\n    absorbed = ABSORB(oil, booms)\n    absorbed.treated.view { meta, _f -> meta.id }";
   writeFileSync(path,source.replace(line,replacement));
  }
  mkdirSync(join(dir,"bin"));
  const quote=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";
  writeFileSync(join(dir,"bin/station"),"#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/main.js"))+' "$@"\n',{mode:0o755});
  const run=spawnSync(process.env["NEXTFLOW"]??"nextflow",["-q","run","main.nf"],{cwd:dir,env:{...process.env,NXF_AGENT_MODE:"false",NXF_ANSI_LOG:"false",ZEROEMIT_FAULTY_STATION:""},encoding:"utf8",timeout:180000});
  if(run.error)throw run.error;
  assert.equal(run.status,0,run.stdout+"\n"+run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/).sort(),["A01","A02","A03"]);
  const score=nativeTreatmentBudget(dir,{max_cost:7,max_remaining:40});
  assert.equal(score.valid,true);assert.equal(score.ok,ok);
  assert.equal(score.cost,cost);assert.equal(score.remaining,remaining);assert.equal(score.residues,residues);assert.equal(score.covered,3);
  console.log("Native strategy "+kind+": cost "+cost+", remaining "+remaining+", residues "+residues+", accepted "+ok);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
