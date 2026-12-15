/** Native value-channel failure is compared as a count and consistent subset,
 * not as a predetermined choice of tiles or a timing measurement. */
import assert from "node:assert/strict";
import { readFileSync,writeFileSync,mkdtempSync,mkdirSync,readdirSync,lstatSync,rmSync,realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseLevel, type Tile } from "../packages/levels/dist/index.js";
import { writeLevelFiles } from "../packages/levels/dist/node.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const p=parseLevel(readFileSync(join(root,"levels/act-04-the-stations/06-share-the-culture.yaml"),"utf8"));
assert(p.ok);
const dir=realpathSync(mkdtempSync(join(tmpdir(),"zeroemit-culture-queue-")));
try{
 await writeLevelFiles(p.level,"starter",dir);
 mkdirSync(join(dir,"bin"));
 const quote=(s:string)=>"'"+s.replaceAll("'","'\\''")+"'";
 writeFileSync(join(dir,"bin/station"),"#!/bin/sh\nexec "+quote(process.execPath)+" "+quote(join(root,"packages/stations/dist/main.js"))+' "$@"\n',{mode:0o755});
 const run=spawnSync(process.env["NEXTFLOW"]??"nextflow",["-q","run","main.nf"],{cwd:dir,env:{...process.env,NXF_AGENT_MODE:"false",NXF_ANSI_LOG:"false"},encoding:"utf8",timeout:180000});
 if(run.error)throw run.error;
 assert.equal(run.status,0,run.stdout+"\n"+run.stderr);
 const work=join(dir,"work");
 const paths=readdirSync(work,{recursive:true,encoding:"utf8"}).filter(f=>/^[^/]+\/[^/]+\/[^/]+$/.test(f)&&lstatSync(join(work,f)).isFile());
 const files=(name:string)=>paths.filter(f=>f.endsWith("/"+name)).map(f=>({dir:f.split("/").slice(0,-1).join("/"),data:JSON.parse(readFileSync(join(work,f),"utf8"))}));
 const prep=files("culture.json"),treated=files("treated.json");
 assert.equal(prep.length,1);assert.deepEqual(prep[0]!.data,{id:"culture-1",agent:"oil_bacteria"});
 assert.equal(treated.length,1);
 const t=treated[0]!,original:Tile|undefined=p.level.map.tiles.find((tile:Tile)=>tile.tile===t.data.tile);
 assert(original);
 const oil=original.pollutants.oil??0,rate=original.terrain==="marsh"?80:70;
 assert.equal(t.data.pollutants.oil,oil-Math.min(Math.floor(oil*rate/100),Math.max(0,oil-15)));
 assert.deepEqual(run.stdout.trim().split(/\r?\n/),[t.data.tile+": "+t.data.pollutants.oil]);
 console.log("Native queue culture: one preparation, one treated reading; two readings remain unprocessed.");

}finally{rmSync(dir,{recursive:true,force:true});}
