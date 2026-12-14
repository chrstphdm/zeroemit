import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {decode,crop} from "./rgba-png.mjs";
const require=createRequire(import.meta.url),dir=resolve(process.argv[2]??".zeroemit/disgusting-v2"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const read=name=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const study=read("material-study.json"),faceStudy=read("face-study.json"),art=read("resolution-study.json");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.6.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js")),createSpatial=require(join(engine,"dist/internal/spatial.js"));
const {Camera}=require(join(engine,"dist/internal/camera.js"));
const layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"],grounds=["sand","rock","urban","clay","marsh"];
const contexts=[];
for(const density of [2,4]){
 const pack=api.defineAssetPack(read("combined-faces-"+density+"x-manifest.json"));
 const base=api.defineAssetPack(read("combined-materials-"+density+"x-manifest.json"));
 assert.equal(Object.keys(pack.frames).length,516);assert.equal(pack.pages.length,4);
 for(const name of Object.keys(base.frames))assert.deepEqual(api.inspectAssetFrame(name,pack),api.inspectAssetFrame(name,base),name);
 const bytes=readFileSync(join(dir,"disgusting-faces-"+density+"x.png"));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),faceStudy.variants[density].sha256);
 const image=decode(bytes);
 assert.deepEqual([image.w,image.h],[pack.pages[3].width,pack.pages[3].height]);
 for(const layer of layers)for(const face of ["x","y"]){
  const name="material-side/"+study.materials[layer]+"/"+face,raw=pack.frames[name],f=api.inspectAssetFrame(name,pack);
  assert.equal(f.source,"external");assert.equal(f.density,density);assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[64,47,32,16]);
  const m=crop(image,raw.x,raw.y,raw.width,raw.height);
  let sidePixels=0,lipPixels=0,deepPixels=0;
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
   const X=(x+.5)/density-32,Y=(y+.5)/density-16,a=face==="x"?X:-X,edge=16-a/2;
   const alpha=m.data[(y*m.w+x)*4+3];
   if(a<0||a>=32||Y< -edge||Y>=edge+15)assert.equal(alpha,0,"face outside geometry");
   if(alpha>0){if(Y>=edge){sidePixels++;if(Y-edge>=8)deepPixels++;}else lipPixels++;}
  }
  assert(sidePixels>0&&lipPixels>0&&deepPixels>0,name);
 }
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:Object.fromEntries(layers.map(t=>[t,{...api.builtInCatalog.layers[t],material:study.materials[t],materialSides:true}])),objects:art.catalogObjects},pack);
 const a=assets.createAssets(pack),scene=createScene(catalog,a),effects=createEffects(catalog,a),lod=createLOD(scene,effects),spatial=createSpatial(a);
 contexts.push({pack,catalog,a,scene,lod,spatial});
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
   const c=contexts[i],p=c.lod.compile(bases[i],level,legacyOpts),ds=p.draws.filter(d=>d.sprite?.startsWith("material-side/")),expected=[];
   for(const hit of p.hits)for(const t of layers)if((!filter||filter.includes(t))&&(hit.pollutants[t]??0)>0){
    for(const [face,dx,dy] of [["x",1,0],["y",0,1]])if(!p.hitIndex.has((hit.x+dx)+","+(hit.y+dy)))expected.push([hit.x,hit.y,t,"material-side/"+study.materials[t]+"/"+face]);
   }
   assert.deepEqual(ds.map(d=>[d.cellX,d.cellY,d.category,d.sprite]),expected);
   for(const d of ds){
    assert.equal(d.alpha,1);assert.equal(d.tint,undefined);assert.equal(d.visualOnly,true);
    assert.deepEqual(c.spatial.bounds(d),[d.x-32,d.y-16,d.x+32,d.y+31]);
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
console.log("20 face frames at two densities; 506 existing frames preserved; "+plans+" plans; "+comparisons+" exact density comparisons. No GPU claim.");
