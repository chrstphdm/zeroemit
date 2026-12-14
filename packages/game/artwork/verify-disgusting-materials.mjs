import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {decode,crop} from "./rgba-png.mjs";
const require=createRequire(import.meta.url),dir=resolve(process.argv[2]??".zeroemit/disgusting-v2"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const read=name=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const terrain=read("manifest.json"),study=read("material-study.json"),art=read("resolution-study.json");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.5.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js")),createSpatial=require(join(engine,"dist/internal/spatial.js"));
const {Camera}=require(join(engine,"dist/internal/camera.js"));
const layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"],grounds=["sand","rock","urban","clay","marsh"],neighbors=[[-1,0],[1,0],[0,-1],[0,1]];
const contexts=[];
for(const density of [2,4]){
 const pack=api.defineAssetPack(read("combined-materials-"+density+"x-manifest.json"));
 assert.equal(Object.keys(pack.frames).length,506);assert.equal(pack.pages.length,3);
 const bytes=readFileSync(join(dir,"disgusting-materials-"+density+"x.png"));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),study.variants[density].sha256);
 const image=decode(bytes);
 for(const name of Object.keys(terrain.frames))assert.deepEqual(api.inspectAssetFrame(name,pack),api.inspectAssetFrame(name,terrain),name);
 for(const [name,frame] of Object.entries(art.variants[density].frames)){
  const f=api.inspectAssetFrame(name,pack);
  assert.equal(f.density,density);assert.deepEqual([f.x,f.y,f.width,f.height,f.anchor.x,f.anchor.y],[frame.x,frame.y,frame.width,frame.height,frame.anchor.x,frame.anchor.y]);
 }
 for(const layer of layers)for(let mask=0;mask<16;mask++){
  const name="material/"+study.materials[layer]+"/"+mask,raw=pack.frames[name],f=api.inspectAssetFrame(name,pack);
  assert.equal(f.source,"external");assert.equal(f.density,density);assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[64,32,32,16]);
  const m=crop(image,raw.x,raw.y,raw.width,raw.height);
  let inside=0;const covered=[0,0,0,0];
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
   const a=(x+.5-m.w/2)/(m.w/2),b=(y+.5-m.h/2)/(m.h/2),u=(a+b)/2+.5,v=(b-a)/2+.5;
   const alpha=m.data[(y*m.w+x)*4+3];
   if(Math.abs(a)+Math.abs(b)>1)assert.equal(alpha,0,"outside diamond");
   if(alpha>0){inside++;if(u<.025)covered[0]++;if(u>.975)covered[1]++;if(v<.025)covered[2]++;if(v>.975)covered[3]++;}
  }
  assert(inside>0);
  covered.forEach((n,bit)=>assert.equal(n>0,Boolean(mask&(1<<bit)),name+" edge "+bit));
 }
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:Object.fromEntries(layers.map(t=>[t,{...api.builtInCatalog.layers[t],material:study.materials[t]}])),objects:art.catalogObjects},pack);
 const a=assets.createAssets(pack),scene=createScene(catalog,a),effects=createEffects(catalog,a),lod=createLOD(scene,effects),spatial=createSpatial(a);
 contexts.push({pack,catalog,a,scene,effects,lod,spatial});
}
let plans=0,comparisons=0;
function check(scene,style,filter){
 const saved=structuredClone(scene);
 const opts={layerStyle:style,surfaceTint:"material",tintOpacity:1,labels:false,...(filter?{layerFilter:filter}:{})};
 const legacyOpts={...opts,pollutionStyle:style,pollutantFilter:filter};delete legacyOpts.layerStyle;delete legacyOpts.layerFilter;
 const legacy={...scene,cells:scene.cells.map(({layers,objects,...c})=>({...c,pollutants:layers??{},agents:objects??[]}))};
 const baseInspection=api.inspectScene(scene,opts,contexts[0].catalog,contexts[0].pack);
 const bases=contexts.map(c=>{assert.deepEqual(api.inspectScene(scene,opts,c.catalog,c.pack),baseInspection);return c.lod.prepare(c.scene.compileScene(legacy,legacyOpts));});
 for(let level=0;level<4;level++){
  let first;
  for(let i=0;i<contexts.length;i++){
   const c=contexts[i],p=c.lod.compile(bases[i],level,legacyOpts),ds=p.draws.filter(d=>d.sprite?.startsWith("material/")),expected=[];
   for(const hit of p.hits)for(const t of layers)if((!filter||filter.includes(t))&&(hit.pollutants[t]??0)>0){
    let mask=0;neighbors.forEach(([dx,dy],bit)=>{if((p.hitIndex.get((hit.x+dx)+","+(hit.y+dy))?.pollutants[t]??0)>0)mask|=1<<bit;});
    expected.push([hit.x,hit.y,t,"material/"+study.materials[t]+"/"+mask]);
   }
   assert.deepEqual(ds.map(d=>[d.cellX,d.cellY,d.category,d.sprite]),expected);
   for(const d of ds){
    assert.equal(d.alpha,1);assert.equal(d.tint,undefined);assert.equal(d.visualOnly,true);
    assert.deepEqual(c.spatial.bounds(d),[d.x-32,d.y-16,d.x+32,d.y+16]);
   }
   const camera=new Camera();camera.resize(180,120);camera.setWorld(p.width,p.height);const visible=[];
   for(const scale of [.35,1,2.4]){camera.set({x:0,y:0,scale});camera.centerOn(p.width/2,p.height/2);visible.push(c.spatial.query(p,camera,true));}
   const result={draws:p.draws,boxes:p.draws.map(d=>c.spatial.bounds(d)),visible,hits:p.hits,groups:p.groups};
   if(i===0)first=result;else{assert.deepEqual(result,first);comparisons++;}
   plans++;
  }
 }
 assert.deepEqual(scene,saved);
}
for(const t of layers){
 const initial={shape:["111","101"],cells:[{x:0,y:0,biome:"sand",layers:{[t]:12},decoration:"none"},{x:1,y:0,biome:"rock",layers:{[t]:12},decoration:"none"},{x:2,y:0,biome:"urban",layers:{[t]:12},decoration:"none",objects:["sewer"]},{x:2,y:1,biome:"marsh",layers:{[t]:12},decoration:"none"},{x:0,y:1,biome:"clay",layers:{},decoration:"none"}]};
 const broken=structuredClone(initial);broken.cells[1].layers={};
 const clean=structuredClone(initial);for(const cell of clean.cells)cell.layers={};
 const mixed=structuredClone(initial);mixed.cells[2].layers={...mixed.cells[2].layers,[layers[(layers.indexOf(t)+1)%5]]:8};
 for(const scenario of [initial,broken,clean,mixed])for(const style of ["zones","map","stacks"])for(const filter of [undefined,[t],[]])check(scenario,style,filter);
}
assert.equal(plans,1440);assert.equal(comparisons,720);
console.log("160 material frames at two densities; 400 ground frames preserved; "+plans+" plans; "+comparisons+" exact density comparisons. No GPU claim.");
