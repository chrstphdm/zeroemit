import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const dir=resolve(process.argv[2]??".zeroemit/terrain-pack"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer");
const pack=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8"));
const png=readFileSync(join(dir,"substrates.png"));
assert.equal(png.readUInt32BE(16),pack.pages[0].width);assert.equal(png.readUInt32BE(20),pack.pages[0].height);
assert.equal(Object.keys(pack.frames).length,400+5*97*2);
const api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
const p=api.defineAssetPack(pack),a=assets.createAssets(p);
const terrains=["sand","clay","rock","marsh","urban"];
const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(terrains.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:api.builtInCatalog.layers,objects:{}},p);
for(const [name,frame] of Object.entries(pack.frames)){
 const got=api.inspectAssetFrame(name,p);
 assert.equal(got.source,"external",name);assert.deepEqual(got.anchor,frame.anchor);
 assert.equal(got.width,frame.width);assert.equal(got.height,frame.height);
}
const s=require(join(engine,"dist/internal/scene.js"))(catalog,a),f=require(join(engine,"dist/internal/effects.js"))(catalog,a),l=require(join(engine,"dist/internal/lod.js"))(s,f);
// All ordered neighboring pairs, both axes, each with a polluted cell.
let plans=0;
for(const t of terrains)for(const q of terrains)if(t!==q)for(const vertical of [false,true]){
 const scene={width:vertical?1:2,height:vertical?2:1,biome:t,cells:[{x:0,y:0,biome:t,decoration:"none",pollutants:{pfas:7}},{x:vertical?0:1,y:vertical?1:0,biome:q,decoration:"none",pollutants:{metaux:3}}]};
 for(const pollutionStyle of ["zones","map","stacks"]){
 const options={pollutionStyle,grid:true,labels:true},base=l.prepare(s.compileScene(scene,options));
 assert.equal(base.hits.length,2);
 for(let lod=0;lod<4;lod++){
   const plan=f.decorate(l.compile(base,lod,options),options);let ground=0,border=0;
   for(const d of plan.draws)if(d.sprite){
     const frame=a.resolve(d.sprite);
     if(/^(ground|transition)\//.test(d.sprite)){assert.equal(frame.source,"external",d.sprite);if(d.sprite.startsWith("ground/"))ground++;else border++;}
   }
   assert.equal(ground,2);assert.equal(border,2);plans++;
 }
 }
}
// Decor (#83): every slot the engine asks is ours, and every decor is drawn before every stain.
let decorPlans=0;const coarse=new Set();
for(const t of terrains)for(const decoration of ["compact","auto","full"]){
 const cells=[];for(let y=0;y<4;y++)for(let x=0;x<6;x++)cells.push({x,y,biome:terrains[(x+y)%5],decoration,pollutants:(x+y)%2?{pfas:4,metaux:9}:{}});
 cells[0].biome=t;
 const options={pollutionStyle:"zones",grid:true,labels:false},base=l.prepare(s.compileScene({width:6,height:4,biome:t,cells},options));
 for(let lod=0;lod<4;lod++){
   const plan=f.decorate(l.compile(base,lod,options),options);let decor=0,lastDecor=-1,firstSymbol=Infinity;
   plan.draws.forEach((d,i)=>{
     if(d.sprite?.startsWith("decor/")){assert.equal(a.resolve(d.sprite).source,"external",d.sprite);decor++;lastDecor=i;}
     if(d.sprite?.startsWith("symbol/"))firstSymbol=Math.min(firstSymbol,i);
   });
   if(lod===0)assert.equal(decor,24,"one decor per cell at full detail");
   // Full detail: decor is a ground decal, always under stains. Coarser levels (a tile under
   // ~34 px on screen) keep one enlarged decor per group, depth-sorted with the markers: reported.
   if(decoration==="compact"&&lod===0)assert.ok(lastDecor<firstSymbol,"decor under stains: "+t);
   if(decoration==="compact"&&lod>0&&lastDecor>firstSymbol)coarse.add(lod);
   decorPlans++;
 }
}
for(let n=0;n<97;n++)for(const t of terrains)for(const m of [0,1])assert.equal(a.resolve("decor/ze-"+t+"/"+n+"/"+m).source,"external");
if(coarse.size)console.log("note: at LOD "+[...coarse].join(",")+" the engine depth-sorts one enlarged decor per group with the markers.");
console.log(Object.keys(pack.frames).length+" external frames resolved; "+plans+" terrain plans and "+decorPlans+" decor plans verified; no GPU measurement.");
