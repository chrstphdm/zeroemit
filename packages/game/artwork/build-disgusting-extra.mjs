// Optional static objects, built from the calibrated original master.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {decode,crop,down,image,put,png} from "./rgba-png.mjs";
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]??".zeroemit/disgusting-v2");
const path=resolve(process.argv[3]??join(here,"disgusting-extra-objects","objects-master-4x.png"));
mkdirSync(out,{recursive:true});
const sha=b=>createHash("sha256").update(b).digest("hex");
const bytes=readFileSync(path);
assert.equal(sha(bytes),"3f4783ac221607b0d56c33ba023ba48de182312078b43a3fca122114244fcc52");
const master=decode(bytes);assert.deepEqual([master.w,master.h],[640,352]);
const defs=[
 ["fecal-waste","Matières fécales","Fecal waste","waste",null],
 ["radioactive-drum","Fût radioactif","Radioactive drum","hazard","radioactive"],
 ["biohazard-bin","Conteneur biologique","Biohazard bin","hazard","biological"],
 ["explosive-crate","Caisse : danger explosif","Explosive warning crate","hazard","explosive"],
 ["mold-mound","Moisissures","Mold mound","infestation",null],
 ["maggot-infestation","Asticots","Maggot infestation","infestation",null],
 ["rotten-fridge","Réfrigérateur putréfié","Rotten refrigerator","waste",null],
 ["sanitary-waste","Déchets sanitaires","Sanitary waste","waste",null]
].map(([id,fr,en,group,hazardKind])=>({id,fr,en,group,hazardKind,explicitOnly:true,requiresDeclaredHazard:hazardKind!==null}));
const objects=Object.fromEntries(defs.map(d=>[d.id,{label:d.fr,sprite:"ze-"+d.id}]));
const family=Object.fromEntries(defs.map(d=>["ze-"+d.id,"plantes"]));
const variants={};
for(const density of [1,2,4]){
 const w=40*density,h=44*density,gap=2*density,stepX=w+2*gap,stepY=h+2*gap;
 const page=image(4*stepX,2*stepY),frames={};
 for(const [i,d] of defs.entries()){
  const source=crop(master,(i%4)*160,Math.floor(i/4)*176,160,176);
  const frame=down(source,4/density);
  assert(frame.data.some((v,j)=>j%4===3&&v>0),d.id);
  const x=i%4*stepX+gap,y=Math.floor(i/4)*stepY+gap;
  put(page,frame,x,y);frames["agent/ze-"+d.id]={page:0,x,y,width:w,height:h,anchor:{x:20*density,y:35*density},density};
 }
 const name="disgusting-extra-"+density+"x.png",b=png(page);
 writeFileSync(join(out,name),b);
 const pack={version:1,pages:[{src:"./"+name,width:page.w,height:page.h}],families:{objects:family},frames};
 writeFileSync(join(out,"disgusting-extra-"+density+"x-manifest.json"),JSON.stringify(pack,null,2)+"\n");
 variants[density]={sha256:sha(b),pack};
 // Compose only when the earlier V6.6 combined manifest is available, leaving it untouched.
 const baseName="combined-faces-"+density+"x-manifest.json";
 if(existsSync(join(out,baseName))){
  const base=JSON.parse(readFileSync(join(out,baseName),"utf8")),merged={...base,pages:[...base.pages,...pack.pages],frames:{...base.frames},families:{...base.families,objects:{...base.families?.objects}}};
  for(const [key,value] of Object.entries(family)){assert(!Object.hasOwn(merged.families.objects,key),"duplicate family "+key);merged.families.objects[key]=value;}
  for(const [key,f] of Object.entries(frames)){assert(!Object.hasOwn(merged.frames,key),"duplicate slot "+key);merged.frames[key]={...f,page:base.pages.length};}
  assert.equal(Object.keys(merged.frames).length,Object.keys(base.frames).length+8);
  writeFileSync(join(out,"combined-extra-"+density+"x-manifest.json"),JSON.stringify(merged,null,2)+"\n");
 }
}
const meta={version:1,masterSha256:sha(bytes),definitions:defs,catalogObjects:objects,variants};
writeFileSync(join(out,"extra-objects-study.json"),JSON.stringify(meta,null,2)+"\n");
const art=Object.fromEntries(Object.entries(variants).map(([d,v])=>[d,{...v.pack,uri:"data:image/png;base64,"+readFileSync(join(out,v.pack.pages[0].src)).toString("base64")}]));
const template=readFileSync(join(here,"disgusting-extra-preview.html"),"utf8");
assert.equal(template.split("__ATLAS_DATA__").length,2);
writeFileSync(join(out,"disgusting-extra-preview.html"),template.replace("__ATLAS_DATA__",()=>JSON.stringify({defs,art})));
console.log("8 original props, 24 frames at three densities; explicit hazard metadata; no production integration.");
