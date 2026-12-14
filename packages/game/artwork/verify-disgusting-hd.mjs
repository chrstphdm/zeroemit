// Experimental contract check, no production dependency.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
const require=createRequire(import.meta.url);
const dir=resolve(process.argv[2]??".zeroemit/disgusting-v2"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const read=name=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const terrain=read("manifest.json"),study=read("resolution-study.json"),baseline=read("combined-v2-manifest.json");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.4.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js")),createSpatial=require(join(engine,"dist/internal/spatial.js"));
const {Camera}=require(join(engine,"dist/internal/camera.js"));
const grounds=["sand","rock","urban","clay","marsh"],layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"];
const contexts=[];
for(const density of [1,2,4]){
 const variant=study.variants[density],bytes=readFileSync(join(dir,variant.src));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),variant.sha256);
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[variant.width,variant.height]);
 const frames={...terrain.frames};
 for(const [name,frame] of Object.entries(variant.frames)){
  assert(!Object.hasOwn(frames,name));frames[name]={...frame,page:terrain.pages.length,density};
 }
 const raw={version:1,pages:[...terrain.pages,{src:variant.src,width:variant.width,height:variant.height}],families:baseline.families,frames};
 assert.equal(Object.keys(raw.frames).length,426);
 const pack=api.defineAssetPack(raw),a=assets.createAssets(pack);
 for(const name of Object.keys(terrain.frames))assert.deepEqual(api.inspectAssetFrame(name,pack),api.inspectAssetFrame(name,terrain),name);
 for(const name of Object.keys(variant.frames)){
  const f=api.inspectAssetFrame(name,pack),g=variant.logicalFrames[name];assert.equal(f.source,"external");assert.equal(f.density,density);
  assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[g.width,g.height,g.anchor.x,g.anchor.y],name);
  assert.equal(f.x,variant.frames[name].x);assert.equal(f.y,variant.frames[name].y);
 }
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:api.builtInCatalog.layers,objects:study.catalogObjects},pack);
 const scene=createScene(catalog,a),effects=createEffects(catalog,a),lod=createLOD(scene,effects),spatial=createSpatial(a);
 contexts.push({density,pack,catalog,scene,effects,lod,spatial,a});
 writeFileSync(join(dir,"combined-v2-"+density+"x-manifest.json"),JSON.stringify(raw,null,2)+"\n");
}
let plans=0,comparisons=0;
function check(scene,style){
 const input=structuredClone(scene);
 const opts={layerStyle:style,labels:false,surfaceTint:"off",symbolScale:{mode:"value",reference:Object.fromEntries(layers.map(k=>[k,12]))}};
 const legacyOpts={...opts,pollutionStyle:style};delete legacyOpts.layerStyle;
 const legacy={...scene,cells:scene.cells.map(({layers,objects,...c})=>({...c,pollutants:layers??{},agents:objects??[]}))};
 const baseInspection=api.inspectScene(scene,opts,contexts[0].catalog,contexts[0].pack);
 const bases=contexts.map(c=>{assert.deepEqual(api.inspectScene(scene,opts,c.catalog,c.pack),baseInspection);return c.lod.prepare(c.scene.compileScene(legacy,legacyOpts));});
 for(let level=0;level<4;level++){
  let first;
  for(let i=0;i<contexts.length;i++){
   const c=contexts[i],p=c.effects.decorate(c.lod.compile(bases[i],level,legacyOpts),legacyOpts);
   const camera=new Camera();camera.resize(180,120);camera.setWorld(p.width,p.height);
   const visibility=[];
   for(const scale of [.35,1,2.4]){
    camera.set({x:0,y:0,scale});for(const [x,y] of [[0,0],[p.width/2,p.height/2],[p.width,p.height]]){camera.centerOn(x,y);visibility.push(c.spatial.query(p,camera,true));}
   }
   for(const d of p.draws)if(d.sprite?.startsWith("symbol/")||d.sprite?.startsWith("agent/"))assert.equal(c.a.resolve(d.sprite).source,"external");
   const result={draws:p.draws,boxes:p.draws.map(d=>c.spatial.bounds(d)),visibility,hits:p.hits,groups:p.groups,width:p.width,height:p.height};
   if(i===0)first=result;else {assert.deepEqual(result,first);comparisons++;}
   plans++;
  }
 }
 assert.deepEqual(scene,input);
}
for(const object of Object.keys(study.catalogObjects))for(const amount of [0,12])for(const includeObject of [false,true])for(const style of ["zones","map","stacks"]){
 check({width:1,height:1,biome:"sand",cells:[{x:0,y:0,decoration:"none",layers:amount?{hydrocarbures:amount}:{},objects:includeObject?[object]:[]}]},style);
}
for(const style of ["zones","map","stacks"])check({shape:["1110","1011"],cells:[{x:0,y:0,biome:"sand",decoration:"none",layers:{hydrocarbures:12,pfas:2},objects:["sewer"]},{x:1,y:0,biome:"rock",decoration:"none",layers:{metaux:5},objects:["battery"]},{x:2,y:0,biome:"urban",decoration:"none",layers:{microplastiques:9,solvants:3},objects:["electronics"]},{x:2,y:1,biome:"clay",decoration:"none",layers:{pfas:8}},{x:3,y:1,biome:"marsh",decoration:"none",layers:{},objects:["biohazard-bag"]}]},style);
assert.equal(plans,1620);assert.equal(comparisons,1080);
console.log("26 art slots x 3 densities; 400 terrain frames unchanged; "+plans+" actual plans; "+comparisons+" exact density comparisons (geometry, data, culling). No GPU claim.");
