// Check the production selection, physical atlas isolation, and real level maps.
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {decode,crop,down} from "./rgba-png.mjs";
const dir=resolve(process.argv[2]??".zeroemit/rc-hd"),engine=resolve(process.argv[3]??".zeroemit/biomerenderer"),game=resolve(process.argv[4]??".zeroemit/rc-main");
const source=resolve(process.argv[5]??".zeroemit/disgusting-v2");
const require=createRequire(import.meta.url),api=require(join(engine,"dist/index.js")),assets=require(join(engine,"dist/assets.js"));
assert.equal(api.API_VERSION,"6.7.0-alpha.0");
const createScene=require(join(engine,"dist/internal/scene.js")),createEffects=require(join(engine,"dist/internal/effects.js")),createLOD=require(join(engine,"dist/internal/lod.js"));
const {parseLevel}=await import(pathToFileURL(join(game,"packages/levels/dist/index.js")).href);
const read=(d,n)=>JSON.parse(readFileSync(join(d,n),"utf8"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const study=read(dir,"rc-study.json"),original=read(source,"combined-corners-4x-manifest.json");
const allowed=["sewer","fatberg","battery","electronics","rotten-food","stagnant-tire","leaking-pipe","chemical-jerrycan","fecal-waste","radioactive-drum","explosive-crate","biohazard-bin","sanitary-waste","diaper","toilet","biohazard-bag"];
const map={oil:"hydrocarbures",metals:"metaux",plastics:"microplastiques",solvents:"solvants",forever:"pfas"};
const colors={oil:"#30334a",metals:"#c8612b",plastics:"#f38cc9",solvents:"#b66cf4",forever:"#c4f9ef"};
const grounds=["sand","clay","rock","marsh","urban"];
assert.deepEqual(study.approved,allowed);
const expected=[...Object.values(map).flatMap(id=>["","/1","/2"].map(v=>"symbol/"+id+v)),...allowed.map(id=>"agent/ze-"+id),...Object.values(map).flatMap(id=>study.materialMasks.map(mask=>"material/ze-"+id+"/"+mask)),...Object.values(map).flatMap(id=>["x","y"].map(face=>"material-side/ze-"+id+"/"+face))].sort();
assert.equal(expected.length,276);
const contexts=[],sourcePages=new Map(),masters=new Map();
for(const density of [4,2]){
 const raw=read(dir,"manifest-"+density+"x.json"),pack=api.defineAssetPack(raw);
 assert.deepEqual(Object.keys(raw.frames).filter(n=>/^(symbol|agent|material|material-side)\//.test(n)).sort(),expected);
 assert.deepEqual(Object.keys(raw.families.objects).sort(),allowed.map(id=>"ze-"+id).sort());
 assert.equal(raw.pages.length,6);
 assert.equal(raw.pages[0].src,"./rc-terrain-"+density+"x.png");
 const a=assets.createAssets(pack);
 for(const [index,p] of raw.pages.entries()){
  const b=readFileSync(join(dir,p.src));assert.equal(sha(b),study.variants[density].pages[index].sha256);
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[p.width,p.height]);
  if(!index)continue;
  const im=decode(b),covered=new Uint8Array(im.w*im.h);
  for(const name of expected){
   const f=raw.frames[name];if(f.page!==index)continue;
   const o=original.frames[name];assert(o,name);
   assert.equal(f.density,density);assert.deepEqual([f.width/density,f.height/density,f.anchor.x/density,f.anchor.y/density],[o.width/4,o.height/4,o.anchor.x/4,o.anchor.y/4],name);
   assert.equal(api.inspectAssetFrame(name,pack).source,"external");
   const sprite=crop(im,f.x,f.y,f.width,f.height);
   if(density===4)masters.set(name,sprite);
   else assert(sprite.data.equals(down(masters.get(name),2).data),name+" density");
   for(let y=f.y;y<f.y+f.height;y++)for(let x=f.x;x<f.x+f.width;x++){const k=y*im.w+x;assert.equal(covered[k],0,"overlap "+name);covered[k]=1;}
   const modified=name==="agent/ze-chemical-jerrycan"||/^(symbol\/(?:metaux|microplastiques)(?:\/|$)|material(?:-side)?\/ze-(?:metaux|microplastiques)\/)/.test(name);
   if(density===4){
    if(!sourcePages.has(o.page))sourcePages.set(o.page,decode(readFileSync(join(source,original.pages[o.page].src))));
    const previous=crop(sourcePages.get(o.page),o.x,o.y,o.width,o.height);
    assert.equal(sprite.data.equals(previous.data),!modified,name+" expected source change");
    if(name.startsWith("material/")||name.startsWith("material-side/"))for(let k=3;k<sprite.data.length;k+=4)assert.equal(sprite.data[k],previous.data[k],name+" alpha changed");
   }
  }
  for(let k=0;k<covered.length;k++)if(!covered[k])assert.equal(im.data.readUInt32BE(k*4),0,"nonempty padding");
 }
 for(const name of Object.keys(raw.frames))assert.equal(api.inspectAssetFrame(name,pack).source,"external",name);
 const catalog=api.defineCatalog({defaultBiome:"sand",biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:"ze-"+t}])),layers:Object.fromEntries(Object.entries(map).map(([id,sprite])=>[id,{label:id,sprite,color:colors[id],material:"ze-"+sprite,materialSides:true,materialCorners:true}])),objects:Object.fromEntries(allowed.map(id=>[id,{label:id,sprite:"ze-"+id}]))},pack);
 const s=createScene(catalog,a),e=createEffects(catalog,a),l=createLOD(s,e);
 contexts.push({pack,catalog,a,s,l});
}
assert.equal(readdirSync(dir).length,15,"unexpected file in distributable pack");
const files=readdirSync(join(game,"levels"),{withFileTypes:true}).filter(d=>d.isDirectory()&&/^act-0[123]-/.test(d.name)).flatMap(d=>readdirSync(join(game,"levels",d.name)).filter(f=>f.endsWith(".yaml")).map(f=>join(game,"levels",d.name,f))).sort();
const levels=[];
for(const f of files){const p=parseLevel(readFileSync(f,"utf8"));assert(p.ok,f);if(p.level.mode==="browser")levels.push(p.level);}
assert(levels.length>0);
let plans=0,comparisons=0;
// Independently project the real map (the production adapter is not replaced here).
function project(level){
 const tiles=level.map.tiles,zones=[...new Set(tiles.map(t=>t.zone))].sort(),first=tiles.some(t=>t.tile.endsWith("00"))?0:1;
 const width=Math.max(...tiles.map(t=>Number(t.tile.slice(1))))-first+1,height=zones.length;
 const shape=Array.from({length:height},()=>Array(width).fill("0"));
 const cells=tiles.map(t=>{const x=Number(t.tile.slice(1))-first,y=zones.indexOf(t.zone);shape[y][x]="1";return {x,y,biome:t.terrain,layers:structuredClone(t.pollutants),label:t.tile,decoration:"compact"};}).sort((a,b)=>a.y-b.y||a.x-b.x);
 return {width,height,shape:shape.map(r=>r.join("")),cells,seed:42};
}
function verify(scene){
 const before=structuredClone(scene);
 for(const style of ["zones","map","stacks"]){
  const opts={layerStyle:style,surfaceTint:"material",tintOpacity:.8,labels:false,grid:true,ambientEffects:false};
  const legacyOpts={...opts,pollutionStyle:style};delete legacyOpts.layerStyle;
  const legacy={...scene,cells:scene.cells.map(({layers,objects,...rest})=>({...rest,pollutants:layers,agents:objects??[]}))};
  const reference=api.inspectScene(scene,opts,contexts[0].catalog,contexts[0].pack);
  const bases=contexts.map(c=>{assert.deepEqual(api.inspectScene(scene,opts,c.catalog,c.pack),reference);return c.l.prepare(c.s.compileScene(legacy,legacyOpts));});
  for(let lod=0;lod<4;lod++){
   let first;
   for(const [i,c] of contexts.entries()){
    const p=c.l.compile(bases[i],lod,legacyOpts);
    for(const d of p.draws){
     if(!d.sprite)continue;
     if(/^(ground|transition|decor|symbol|material|material-side|agent)\//.test(d.sprite)||d.sprite==="grid/overlay")assert.equal(c.a.resolve(d.sprite).source,"external",d.sprite);
     if(/^material(?:-side)?\//.test(d.sprite)){const hit=p.hitIndex.get(d.cellX+","+d.cellY);assert(hit?.pollutants[d.category]>0);}
    }
    const result={draws:p.draws,hits:p.hits,groups:p.groups,width:p.width,height:p.height};
    if(i===0)first=result;else{assert.deepEqual(result,first);comparisons++;}
    plans++;
   }
  }
 }
 assert.deepEqual(scene,before);
}
for(const level of levels)verify(project(level));
// Object fixture, explicitly supplied by the host. Current level format has no object declarations.
verify({width:allowed.length,height:1,shape:["1".repeat(allowed.length)],cells:allowed.map((id,x)=>({x,y:0,biome:grounds[x%5],layers:{oil:2,plastics:5,metals:3},objects:[id],decoration:"compact"})),seed:42});
assert.equal(plans,24*(levels.length+1));assert.equal(comparisons,12*(levels.length+1));
console.log("RC pack: "+expected.length+" approved art slots, "+levels.length+" real browser levels, "+plans+" plans, "+comparisons+" exact density comparisons; isolated atlas pixels and explicit object fixture. No GPU or gameplay claim.");
