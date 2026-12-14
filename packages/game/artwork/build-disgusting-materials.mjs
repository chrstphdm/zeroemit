// Static surface atlas from original V2 source pixels. No simulation or runtime dependencies.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {image,png,decode,crop,put,down} from "./rgba-png.mjs";
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]??".zeroemit/disgusting-v2");
const masterPath=resolve(process.argv[3]??join(here,"disgusting-v2","masters-4x.png"));
mkdirSync(out,{recursive:true});
const sha=b=>createHash("sha256").update(b).digest("hex");
const bytes=readFileSync(masterPath);
assert.equal(sha(bytes),"6023b388e9a2c49c32425b57f85f21991af05c9aaf503d9277c505bff22ebed6");
const master=decode(bytes);
assert.deepEqual([master.w,master.h],[768,704]);
const layers=["hydrocarbures","metaux","microplastiques","solvants","pfas"],labels=["Hydrocarbures","Métaux","Microplastiques","Solvants","PFAS"];
const grounds=["sand","rock","urban","clay","marsh"];
// Opaque rectangles in the five calibrated source sprites.
const rectangles=[[43,30,110,47],[59,19,74,68],[63,30,78,66],[59,28,90,58],[45,40,85,52]];
const samples=rectangles.map(([x,y,w,h],i)=>{const a=crop(master,(i%4)*192+x,Math.floor(i/4)*176+y,w,h);for(let n=3;n<a.data.length;n+=4)assert(a.data[n]>=250,"source sample must be opaque");return a;});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mirror=t=>1-Math.abs(2*t-1);
function pixel(sample,u,v,mask){
 if(u<0||u>=1||v<0||v>=1)return [0,0,0,0];
 const a=mirror(u),b=mirror(v);
 const edgeNoise=.012*Math.sin(23*a+7*b)*Math.cos(15*b+5*a)+.007*Math.cos(39*a+11*b);
 let field=.425-Math.hypot(u-.5,v-.5)+edgeNoise;
 const half=t=>.30+.018*Math.sin(mirror(t)*17);
 if(mask&1)field=Math.max(field,Math.min(.57-u,half(u)-Math.abs(v-.5)));
 if(mask&2)field=Math.max(field,Math.min(u-.43,half(u)-Math.abs(v-.5)));
 if(mask&4)field=Math.max(field,Math.min(.57-v,half(v)-Math.abs(u-.5)));
 if(mask&8)field=Math.max(field,Math.min(v-.43,half(v)-Math.abs(u-.5)));
 const coverage=clamp((field+.008)/.016,0,1);
 if(coverage===0)return [0,0,0,0];
 const x=Math.round(a*(sample.w-1)),y=Math.round(b*(sample.h-1)),k=(y*sample.w+x)*4;
 const shade=.78+.22*clamp(field/.065,0,1),rim=field>0&&field<.014?.12:0;
 const rgb=[0,1,2].map(c=>Math.round(clamp(sample.data[k+c]*shade+(255-sample.data[k+c])*rim,0,255)));
 return [...rgb,Math.round(coverage*255)];
}
let edgeChecks=0;
for(const sample of samples)for(const [bit,opposite] of [[1,2],[4,8]])for(let mask=0;mask<16;mask++)for(let other=0;other<16;other++){
 if(!(mask&bit)||!(other&opposite))continue;
 for(let j=0;j<=100;j++){
  const t=(j+.5)/101,d=.012;
  const a=bit===1?pixel(sample,d,t,mask):pixel(sample,t,d,mask);
  const b=bit===1?pixel(sample,1-d,t,other):pixel(sample,t,1-d,other);
  assert.deepEqual(a,b,"connected edge profile");
  edgeChecks++;
 }
}
const variants={},w4=256,h4=128;
function frame(sample,mask){
 const im=image(w4,h4);
 for(let y=0;y<h4;y++)for(let x=0;x<w4;x++){
  const a=(x+.5-w4/2)/(w4/2),b=(y+.5-h4/2)/(h4/2),u=(a+b)/2+.5,v=(b-a)/2+.5;
  im.data.set(pixel(sample,u,v,mask),(y*w4+x)*4);
 }
 return im;
}
const masters=layers.flatMap((id,k)=>Array.from({length:16},(_,mask)=>({id,mask,im:frame(samples[k],mask)})));
for(const density of [2,4]){
 const w=64*density,h=32*density,page=image(8*w,10*h),frames={};
 for(const [i,m] of masters.entries()){
  const f=down(m.im,4/density),x=i%8*w,y=Math.floor(i/8)*h;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(Math.abs((xx+.5-w/2)/(w/2))+Math.abs((yy+.5-h/2)/(h/2))>1)f.data.fill(0,(yy*w+xx)*4,(yy*w+xx)*4+4);
  assert(f.data.some((v,i)=>i%4===3&&v===255));
  put(page,f,x,y);frames["material/ze-"+m.id+"/"+m.mask]={page:0,x,y,width:w,height:h,anchor:{x:w/2,y:h/2},density};
 }
 const name="disgusting-materials-"+density+"x.png",b=png(page);
 writeFileSync(join(out,name),b);
 const pack={version:1,pages:[{src:"./"+name,width:page.w,height:page.h}],frames};
 writeFileSync(join(out,"disgusting-materials-"+density+"x-manifest.json"),JSON.stringify(pack,null,2)+"\n");
 variants[density]={sha256:sha(b),pack};
}
const terrain=JSON.parse(readFileSync(join(out,"manifest.json"),"utf8"));
const study=JSON.parse(readFileSync(join(out,"resolution-study.json"),"utf8"));
const baseline=JSON.parse(readFileSync(join(out,"combined-v2-manifest.json"),"utf8"));
for(const density of [2,4]){
 const v=study.variants[density],m=variants[density].pack,frames={...terrain.frames};
 for(const [name,f] of Object.entries(v.frames))frames[name]={...f,page:terrain.pages.length,density};
 for(const [name,f] of Object.entries(m.frames)){assert(!Object.hasOwn(frames,name));frames[name]={...f,page:terrain.pages.length+1};}
 const combined={version:1,pages:[...terrain.pages,{src:v.src,width:v.width,height:v.height},...m.pages],families:baseline.families,frames};
 assert.equal(Object.keys(combined.frames).length,506);
 writeFileSync(join(out,"combined-materials-"+density+"x-manifest.json"),JSON.stringify(combined,null,2)+"\n");
}
const metadata={version:1,masterSha256:sha(bytes),rectangles,edgeChecks,materials:Object.fromEntries(layers.map(id=>[id,"ze-"+id])),variants:Object.fromEntries(Object.entries(variants).map(([d,v])=>[d,{sha256:v.sha256}]))};
writeFileSync(join(out,"material-study.json"),JSON.stringify(metadata,null,2)+"\n");
const images={terrain:"data:image/png;base64,"+readFileSync(join(out,"substrates.png")).toString("base64"),material:"data:image/png;base64,"+readFileSync(join(out,"disgusting-materials-4x.png")).toString("base64")};
const data={terrain:terrain.frames,material:variants[4].pack.frames,grounds,layers,labels,images};
const template=readFileSync(join(here,"disgusting-materials-preview.html"),"utf8");
assert.equal(template.split("__ATLAS_DATA__").length,2);
writeFileSync(join(out,"disgusting-materials-preview.html"),template.replace("__ATLAS_DATA__",()=>JSON.stringify(data)));
console.log("Five source textures; 80 slots at each density; "+edgeChecks+" matching edge-profile checks; 506 combined frames.");
