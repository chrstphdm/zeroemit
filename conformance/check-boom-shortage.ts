/** Native shortage is intentionally compared as a count and consistent subset,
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
const p=parseLevel(readFileSync(join(root,"levels/act-04-the-stations/05-braid-enough.yaml"),"utf8"));
assert(p.ok);
const dir=realpathSync(mkdtempSync(join(tmpdir(),"zeroemit-boom-shortage-")));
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
 const prep=files("booms.json"),treated=files("treated.json"),residue=files("residue.json");
 assert.equal(prep.length,1);assert.deepEqual(prep[0]!.data,["boom-1","boom-2"]);
 assert.equal(treated.length,2);assert.equal(residue.length,2);
 assert.equal(new Set(treated.map(f=>f.data.tile)).size,2);
 for(const t of treated){
  const original:Tile|undefined=p.level.map.tiles.find((tile:Tile)=>tile.tile===t.data.tile);
  const waste=residue.find(f=>f.dir===t.dir);
  assert(original&&waste);
  assert.equal(waste.data.tile,t.data.tile);
  assert.equal(t.data.pollutants.oil+waste.data.pollutants.soaked_booms,original.pollutants.oil);
 }
 const lines=run.stdout.trim().split(/\r?\n/).sort();
 assert.deepEqual(lines,treated.map(f=>f.data.tile+": "+f.data.pollutants.oil).sort());
 console.log("Native shortage: 2 fabricated booms, 2 distinct treated readings, 2 paired residue files; third reading remains unprocessed.");
}finally{rmSync(dir,{recursive:true,force:true});}
