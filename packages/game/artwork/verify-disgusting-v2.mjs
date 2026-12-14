import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const dir=resolve(process.argv[2]??'.zeroemit/disgusting-v2'),engine=resolve(process.argv[3]??'.zeroemit/biomerenderer');
const read=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const terrain=read('manifest.json'),pack=read('disgusting-v2-manifest.json'),combined=read('combined-v2-manifest.json'),meta=read('resolution-study.json');
const materials=['hydrocarbures','metaux','microplastiques','solvants','pfas'];
const grounds=['sand','rock','urban','clay','marsh'];
assert.equal(meta.runtimeCompatibleDensity,1);assert.equal(meta.definitions.length,16);assert.equal(Object.keys(pack.frames).length,26);assert.equal(Object.keys(combined.frames).length,426);assert.equal(combined.pages.length,2);
for(const [density,v] of Object.entries(meta.variants)){
 const d=Number(density),png=readFileSync(join(dir,v.src));assert.equal(digest(png),v.sha256);assert.equal(png.readUInt32BE(16),v.width);assert.equal(png.readUInt32BE(20),v.height);
 for(const [name,f] of Object.entries(v.frames)){
  const logical=pack.frames[name];assert(logical,name);assert.deepEqual([f.x,f.y,f.width,f.height,f.anchor.x,f.anchor.y],[logical.x,logical.y,logical.width,logical.height,logical.anchor.x,logical.anchor.y].map(n=>n*d));
 }
}
for(const page of combined.pages){const png=readFileSync(join(dir,page.src));assert.equal(png.readUInt32BE(16),page.width);assert.equal(png.readUInt32BE(20),page.height);}
// Pure, exact inspection and draw plans from the pinned real engine, without WebGL.
const api=require(join(engine,'dist/index.js')),assets=require(join(engine,'dist/assets.js'));
const standard=api.defineAssetPack(terrain),alternative=api.defineAssetPack(combined);
for(const name of Object.keys(terrain.frames))assert.deepEqual(api.inspectAssetFrame(name,standard),api.inspectAssetFrame(name,alternative),name);
for(const [name,f] of Object.entries(pack.frames)){const got=api.inspectAssetFrame(name,alternative);assert.equal(got.source,'external');assert.deepEqual(got.anchor,f.anchor);assert.equal(got.width,f.width);assert.equal(got.height,f.height);if(name.startsWith('symbol/')){assert.equal(api.inspectAssetFrame(name,standard).source,'reference');assert(got.anchor.x<=24&&got.width-got.anchor.x<=24&&got.anchor.y<=19&&got.height-got.anchor.y<=11);}}
const baseCatalog={defaultBiome:'sand',biomes:Object.fromEntries(grounds.map(t=>[t,{label:t,sprite:'ze-'+t}])),layers:api.builtInCatalog.layers,objects:{}};
const normalCatalog=api.defineCatalog(baseCatalog,standard),catalog=api.defineCatalog({...baseCatalog,objects:meta.catalogObjects},alternative);
const options={layerStyle:'zones',labels:false,surfaceTint:'off',symbolScale:{mode:'value',reference:Object.fromEntries(materials.map(k=>[k,12]))}};
const a=assets.createAssets(alternative),s=require(join(engine,'dist/internal/scene.js'))(catalog,a),f=require(join(engine,'dist/internal/effects.js'))(catalog,a),l=require(join(engine,'dist/internal/lod.js'))(s,f);
let plans=0,comparisons=0;
for(const amount of [0,2,12]){
 const scene={width:5,height:1,cells:grounds.map((t,x)=>({x,y:0,biome:t,decoration:'none',layers:amount?{[materials[x]]:amount}:{}}))};
 const input=structuredClone(scene);
 assert.deepEqual(api.inspectScene(scene,options,normalCatalog,standard),api.inspectScene(scene,options,catalog,alternative));assert.deepEqual(scene,input);comparisons++;
}
for(const object of Object.keys(meta.catalogObjects))for(const amount of [0,12])for(const includeObject of [false,true])for(const style of ['zones','map','stacks']){
 const layers=amount?{hydrocarbures:amount}:{},objects=includeObject?[object]:[];
 const scene={width:1,height:1,biome:'sand',cells:[{x:0,y:0,biome:'sand',layers,objects,decoration:'none'}]};const input=structuredClone(scene);
 const opts={...options,layerStyle:style},snap=api.inspectScene(scene,opts,catalog,alternative);assert.deepEqual(snap.cells[0].layers,layers);assert.deepEqual(snap.cells[0].objects,objects);assert.deepEqual(scene,input);
 const legacy={...scene,cells:[{x:0,y:0,biome:'sand',pollutants:layers,agents:objects,decoration:'none'}]};const legacyOpts={pollutionStyle:style,labels:false,surfaceTint:'off',symbolScale:options.symbolScale};const base=l.prepare(s.compileScene(legacy,legacyOpts));
 for(let lod=0;lod<4;lod++){
  const plan=f.decorate(l.compile(base,lod,legacyOpts),legacyOpts),symbols=plan.draws.filter(d=>d.sprite?.startsWith('symbol/')),props=plan.draws.filter(d=>d.sprite?.startsWith('agent/'));
  for(const d of [...symbols,...props])assert.equal(a.resolve(d.sprite).source,'external',d.sprite);
  if(!amount)assert.equal(symbols.length,0);if(style==='zones'&&lod===0)assert.equal(symbols.length,amount?1:0);
  assert.equal(props.length,includeObject&&style!=='map'?1:0);
  if(props.length)assert.equal(props[0].sprite,'agent/ze-'+object);
  plans++;
 }
}
assert.equal(plans,528);assert.equal(comparisons,3);
console.log('Disgusting V2: 26 external resources, 400 unchanged terrain frames, 3 equivalent inspections, 528 renderer plans. No GPU claim.');
