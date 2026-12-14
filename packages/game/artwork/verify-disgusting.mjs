import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const dir=resolve(process.argv[2]??".zeroemit/disgusting"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
const read=n=>JSON.parse(readFileSync(join(dir,n),"utf8"));
const terrain=read("manifest.json"),disgusting=read("disgusting-manifest.json"),combined=read("combined-manifest.json");
const standard=api.defineAssetPack(terrain),alternative=api.defineAssetPack(combined);
assert.equal(Object.keys(disgusting.frames).length,15);
assert.equal(Object.keys(combined.frames).length,415);
assert.equal(combined.pages.length,2);
for(const page of combined.pages){
 const bytes=readFileSync(join(dir,page.src));
 assert.equal(bytes.readUInt32BE(16),page.width);assert.equal(bytes.readUInt32BE(20),page.height);
}
for(const name of Object.keys(terrain.frames))assert.deepEqual(api.inspectAssetFrame(name,standard),api.inspectAssetFrame(name,alternative),name);
for(const [name,frame] of Object.entries(disgusting.frames)){
 const a=api.inspectAssetFrame(name,standard),b=api.inspectAssetFrame(name,alternative);
 assert.equal(a.source,"reference");assert.equal(b.source,"external");
 assert.deepEqual(b.anchor,frame.anchor);assert.equal(b.width,frame.width);assert.equal(b.height,frame.height);
 // Visible geometry fits the existing reserved marker rectangle.
 assert(b.anchor.x<=24&&b.width-b.anchor.x<=24&&b.anchor.y<=19&&b.height-b.anchor.y<=13);
}
const terrains=["sand","rock","urban","clay","marsh"],layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"];
const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(terrains.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:api.builtInCatalog.layers,objects:{}},alternative);
let checked=0;
for(const amount of [0,2,12])for(const style of ["zones","map","stacks"]){
 const scene={width:5,height:1,cells:terrains.map((t,x)=>({x,y:0,biome:t,decoration:"none",layers:amount?{[layers[x]]:amount}:{}}))};
 const options={layerStyle:style,labels:false,surfaceTint:"off",symbolScale:{mode:"value",reference:Object.fromEntries(layers.map(k=>[k,12]))}};
 const original=structuredClone(scene);
 assert.deepEqual(api.inspectScene(scene,options,catalog,standard),api.inspectScene(scene,options,catalog,alternative));
 assert.deepEqual(scene,original);
 const a=assets.createAssets(alternative),s=require(join(engine,"dist/internal/scene.js"))(catalog,a),f=require(join(engine,"dist/internal/effects.js"))(catalog,a),l=require(join(engine,"dist/internal/lod.js"))(s,f);
 const legacy={...scene,biome:"sand",cells:scene.cells.map(({layers,...c})=>({...c,pollutants:layers}))};
 const opts={pollutionStyle:style,labels:false,surfaceTint:"off",symbolScale:options.symbolScale};
 const base=l.prepare(s.compileScene(legacy,opts));
 for(let lod=0;lod<4;lod++){
  const plan=f.decorate(l.compile(base,lod,opts),opts);
  const symbols=plan.draws.filter(d=>d.sprite?.startsWith("symbol/"));
  for(const d of symbols)assert.equal(a.resolve(d.sprite).source,"external",d.sprite);
  if(lod===0&&style==="zones")assert.equal(symbols.length,amount?5:0);
  if(!amount)assert.equal(symbols.length,0);
  checked++;
 }
}
console.log("15 custom symbols, 400 unchanged terrain frames, 9 equivalent scene inspections, "+checked+" actual draw plans; no GPU claim.");
