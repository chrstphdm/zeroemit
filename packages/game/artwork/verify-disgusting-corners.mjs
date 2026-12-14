import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {decode,crop} from "./rgba-png.mjs";
const require=createRequire(import.meta.url),dir=resolve(process.argv[2]??".zeroemit/disgusting-v2"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const read=name=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const study=read("corner-study.json"),material=read("material-study.json"),art=read("resolution-study.json"),extra=read("extra-objects-study.json");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.7.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js")),createSpatial=require(join(engine,"dist/internal/spatial.js"));
const layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"],grounds=["sand","rock","urban","clay","marsh"],orth=[[-1,0],[1,0],[0,-1],[0,1]],diag=[[-1,-1,5,16],[1,-1,6,32],[1,1,10,64],[-1,1,9,128]];
assert.equal(study.masks.length,47);
let checked=0;
const contexts=[];
for(const density of [2,4]){
 const pack=api.defineAssetPack(read("combined-corners-"+density+"x-manifest.json")),base=api.defineAssetPack(read("combined-extra-"+density+"x-manifest.json"));
 assert.equal(Object.keys(pack.frames).length,679);assert.equal(pack.pages.length,6);
 for(const name of Object.keys(base.frames))assert.deepEqual(api.inspectAssetFrame(name,pack),api.inspectAssetFrame(name,base),name);
 const bytes=readFileSync(join(dir,"disgusting-corners-"+density+"x.png"));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),study.variants[density].sha256);
 const im=decode(bytes),legacyIm=decode(readFileSync(join(dir,"disgusting-materials-"+density+"x.png")));
 assert.deepEqual([im.w,im.h],[pack.pages[5].width,pack.pages[5].height]);
 for(const t of layers)for(const mask of study.masks){
  const name="material/"+material.materials[t]+"/"+mask,raw=pack.frames[name],f=api.inspectAssetFrame(name,pack);
  assert.equal(f.source,"external");assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[64,32,32,16]);
  const m=crop(mask>15?im:legacyIm,raw.x,raw.y,raw.width,raw.height);
  const corners=[[],[],[],[]];
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
   const a=(x+.5-m.w/2)/(m.w/2),b=(y+.5-m.h/2)/(m.h/2),u=(a+b)/2+.5,v=(b-a)/2+.5,alpha=m.data[(y*m.w+x)*4+3];
   if(Math.abs(a)+Math.abs(b)>1){assert.equal(alpha,0);continue;}
   const flags=[u<.06&&v<.06,u>.94&&v<.06,u>.94&&v>.94,u<.06&&v>.94];
   // Test interior corner samples; edge pixels may have subpixel antialias coverage.
   if(u>.02&&u<.98&&v>.02&&v<.98)flags.forEach((v,i)=>{if(v)corners[i].push(alpha);});
  }
  for(let i=0;i<4;i++){assert(corners[i].length>0);assert(corners[i].every(a=>a===(mask&(16<<i)?255:0)),name+" corner "+i);}
  checked++;
 }
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:Object.fromEntries(layers.map(t=>[t,{...api.builtInCatalog.layers[t],material:material.materials[t],materialCorners:true,materialSides:true}])),objects:{...art.catalogObjects,...extra.catalogObjects}},pack);
 const a=assets.createAssets(pack),s=createScene(catalog,a),e=createEffects(catalog,a),l=createLOD(s,e),spatial=createSpatial(a);
 contexts.push({pack,catalog,s,l,spatial});
}
let plans=0,comparisons=0;
for(const t of layers){
 const solid={width:3,height:3,cells:[{x:0,y:0,biome:"sand",layers:{[t]:12},decoration:"compact"},{x:1,y:0,biome:"clay",layers:{[t]:8},decoration:"compact"},{x:0,y:1,biome:"rock",layers:{[t]:4},decoration:"compact"},{x:1,y:1,biome:"marsh",layers:{[t]:5},objects:["sewer"],decoration:"compact"}]};
 const clean=structuredClone(solid);clean.cells[3].layers={};
 const hole={shape:["111","101","111"],cells:solid.cells.slice(0,3)};
 const mixed=structuredClone(solid);mixed.cells[3].layers={[layers[(layers.indexOf(t)+1)%5]]:8};
 for(const scenario of [solid,clean,hole,mixed])for(const style of ["zones","map","stacks"])for(const filter of [undefined,[t],[]]){
  const saved=structuredClone(scenario),opts={layerStyle:style,surfaceTint:"material",tintOpacity:1,labels:false,...(filter?{layerFilter:filter}:{})};
  const legacyOpts={...opts,pollutionStyle:style,pollutantFilter:filter};delete legacyOpts.layerStyle;delete legacyOpts.layerFilter;
  const legacy={...scenario,cells:scenario.cells.map(({layers,objects,...c})=>({...c,pollutants:layers??{},agents:objects??[]}))};
  const inspection=api.inspectScene(scenario,opts,contexts[0].catalog,contexts[0].pack);
  for(let level=0;level<4;level++){
   let first;
   for(const c of contexts){
    assert.deepEqual(api.inspectScene(scenario,opts,c.catalog,c.pack),inspection);
    const p=c.l.compile(c.l.prepare(c.s.compileScene(legacy,legacyOpts)),level,legacyOpts),ds=p.draws.filter(d=>d.sprite?.startsWith("material/")),expected=[];
    for(const h of p.hits)for(const layer of layers)if((!filter||filter.includes(layer))&&(h.pollutants[layer]??0)>0){
     const present=(dx,dy)=>(p.hitIndex.get((h.x+dx)+","+(h.y+dy))?.pollutants[layer]??0)>0;
     let mask=0;orth.forEach(([dx,dy],i)=>{if(present(dx,dy))mask|=1<<i;});
     diag.forEach(([dx,dy,edges,bit])=>{if((mask&edges)===edges&&present(dx,dy))mask|=bit;});
     expected.push([h.x,h.y,layer,"material/"+material.materials[layer]+"/"+mask]);
    }
    assert.deepEqual(ds.map(d=>[d.cellX,d.cellY,d.category,d.sprite]),expected);
    if(ds.length){
     const lastDecal=p.draws.findLastIndex(d=>d.sprite?.startsWith("decor/")&&d.sprite.endsWith("/1"));
     assert(lastDecal<p.draws.findIndex(d=>d.sprite?.startsWith("material/")));
    }
    if(scenario===solid&&filter?.length!==0)assert.equal(ds.filter(d=>+d.sprite.split("/").at(-1)>15).length,4);
    if(scenario!==solid)assert.equal(ds.filter(d=>+d.sprite.split("/").at(-1)>15).length,0);
    const result={draws:p.draws,hits:p.hits,groups:p.groups,boxes:p.draws.map(d=>c.spatial.bounds(d))};
    if(first){assert.deepEqual(result,first);comparisons++;}else first=result;
    plans++;
   }
  }
  assert.deepEqual(scenario,saved);
 }
}
assert.equal(checked,470);assert.equal(plans,1440);assert.equal(comparisons,720);
console.log(checked+" actual material frames including all four corner pixel regions; "+plans+" plans; "+comparisons+" exact density comparisons. No GPU claim.");
