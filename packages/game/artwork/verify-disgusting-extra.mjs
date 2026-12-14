import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {decode,crop} from "./rgba-png.mjs";
const require=createRequire(import.meta.url),dir=resolve(process.argv[2]??".zeroemit/disgusting-v2");
const read=name=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const meta=read("extra-objects-study.json"),sha=b=>createHash("sha256").update(b).digest("hex");
assert.equal(meta.definitions.length,8);assert.equal(new Set(meta.definitions.map(d=>d.id)).size,8);
assert(meta.definitions.every(d=>d.explicitOnly&&d.requiresDeclaredHazard===(d.hazardKind!==null)));
assert.deepEqual(meta.definitions.filter(d=>d.requiresDeclaredHazard).map(d=>d.hazardKind),["radioactive","biological","explosive"]);
for(const density of [1,2,4]){
 const p=read("disgusting-extra-"+density+"x-manifest.json"),bytes=readFileSync(join(dir,p.pages[0].src)),im=decode(bytes);
 assert.equal(sha(bytes),meta.variants[density].sha256);assert.deepEqual([im.w,im.h],[p.pages[0].width,p.pages[0].height]);assert.equal(Object.keys(p.frames).length,8);
 for(const d of meta.definitions){
  const name="agent/ze-"+d.id,f=p.frames[name];assert(f,name);
  assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[40,44,20,35]);assert.equal(f.density,density);
  const a=crop(im,f.x,f.y,f.width,f.height);
  assert(a.data.some((v,i)=>i%4===3&&v>0),name);assert(a.data.some((v,i)=>i%4===3&&v===0),name+" transparency");
 }
}
console.log("24 actual object frames verified; 3 explicit hazard metadata entries.");
// Local asset-only verification can be used without the engine or the earlier combined manifests.
if(process.argv.includes("--assets-only"))process.exit(0);
const engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.6.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js")),createSpatial=require(join(engine,"dist/internal/spatial.js"));
const art=read("resolution-study.json"),study=read("material-study.json");
const layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"],grounds=["sand","rock","urban","clay","marsh"],contexts=[];
for(const density of [2,4]){
 const pack=api.defineAssetPack(read("combined-extra-"+density+"x-manifest.json")),base=api.defineAssetPack(read("combined-faces-"+density+"x-manifest.json"));
 assert.equal(Object.keys(pack.frames).length,524);assert.equal(pack.pages.length,5);
 for(const name of Object.keys(base.frames))assert.deepEqual(api.inspectAssetFrame(name,pack),api.inspectAssetFrame(name,base),name);
 for(const d of meta.definitions){const f=api.inspectAssetFrame("agent/ze-"+d.id,pack);assert.equal(f.source,"external");assert.equal(f.density,density);}
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:Object.fromEntries(layers.map(t=>[t,{...api.builtInCatalog.layers[t],material:study.materials[t],materialSides:true}])),objects:{...art.catalogObjects,...meta.catalogObjects}},pack);
 const a=assets.createAssets(pack),s=createScene(catalog,a),e=createEffects(catalog,a),l=createLOD(s,e),spatial=createSpatial(a);
 contexts.push({pack,catalog,s,l,spatial});
}
let plans=0,comparisons=0;
for(const d of meta.definitions)for(const amount of [0,12])for(const include of [false,true])for(const style of ["zones","map","stacks"]){
 const scene={width:1,height:1,cells:[{x:0,y:0,decoration:"none",layers:amount?{hydrocarbures:amount}:{},objects:include?[d.id]:[]}]};
 const before=structuredClone(scene),opts={layerStyle:style,surfaceTint:"material",labels:false},legacyOpts={pollutionStyle:style,surfaceTint:"material",labels:false};
 const legacy={...scene,cells:scene.cells.map(({layers,objects,...c})=>({...c,pollutants:layers,agents:objects}))};
 const firstInspection=api.inspectScene(scene,opts,contexts[0].catalog,contexts[0].pack);
 for(let lod=0;lod<4;lod++){
  let first;
  for(const c of contexts){
   assert.deepEqual(api.inspectScene(scene,opts,c.catalog,c.pack),firstInspection);
   const p=c.l.compile(c.l.prepare(c.s.compileScene(legacy,legacyOpts)),lod,legacyOpts);
   const objects=p.draws.filter(x=>x.sprite?.startsWith("agent/"));
   assert.equal(objects.length,include&&style!=="map"?1:0);
   if(objects.length)assert.equal(objects[0].sprite,"agent/ze-"+d.id);
   const result={draws:p.draws,hits:p.hits,groups:p.groups,boxes:p.draws.map(x=>c.spatial.bounds(x))};
   if(first){assert.deepEqual(result,first);comparisons++;}else first=result;
   plans++;
  }
 }
 assert.deepEqual(scene,before);
}
assert.equal(plans,768);assert.equal(comparisons,384);
console.log("8 props × explicit presence/absence × pollution presence/absence × styles × LOD × densities: "+plans+" plans; "+comparisons+" exact comparisons. No GPU claim.");
