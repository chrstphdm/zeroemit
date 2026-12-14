// Static viscous face textures derived from the committed V2 master.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {image,png,decode,crop,put,down} from "./rgba-png.mjs";
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]??".zeroemit/disgusting-v2");
const read=name=>JSON.parse(readFileSync(join(out,name),"utf8"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const study=read("material-study.json"),masterBytes=readFileSync(join(here,"disgusting-v2","masters-4x.png"));
assert.equal(sha(masterBytes),study.masterSha256);
const master=decode(masterBytes),ids=["hydrocarbures","metaux","microplastiques","solvants","pfas"];
const labels=["Hydrocarbures","Métaux","Microplastiques","Solvants","PFAS"],grounds=["sand","rock","urban","clay","marsh"];
const samples=study.rectangles.map(([x,y,w,h],i)=>crop(master,(i%4)*192+x,Math.floor(i/4)*176+y,w,h));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const mirror=t=>1-Math.abs(2*(t-Math.floor(t))-1);
const w4=256,h4=188;
function allowed(x,y,face){
 const a=face==="x"?x:-x,edge=16-a/2;
 return a>=0&&a<32&&y>=-edge&&y<edge+15;
}
function makeFace(sample,i,face){
 const im=image(w4,h4),phase=i*.73+(face==="y"?1.3:0);
 for(let py=0;py<h4;py++)for(let px=0;px<w4;px++){
  const x=(px+.5)/4-32,y=(py+.5)/4-16;
  if(!allowed(x,y,face))continue;
  const a=Math.abs(x),t=a/32,edge=16-a/2,z=y-edge;
  // Taper the top lip; broad irregular tongues join the existing central surface.
  const taper=clamp(Math.sin(Math.PI*t)*1.6,0,1);
  const lip=12*taper*(.83+.17*Math.cos(11*t+phase));
  const dripA=gauss(t,.22+.025*Math.sin(phase),.064);
  const dripB=gauss(t,.51+.035*Math.cos(phase),.093);
  const dripC=gauss(t,.76-.03*Math.sin(phase),.052);
  const length=taper*clamp(2+10*dripA+12*dripB+9*dripC+1.5*Math.sin(22*t+phase),0,14.75);
  let alpha=0;
  if(z<0)alpha=clamp((z+lip)*1.6,0,1)*clamp(taper*2,0,1);
  else alpha=clamp((length-z)*2,0,1)*clamp(taper*3,0,1);
  if(alpha===0)continue;
  // Stretch the source vertically down the face; narrow specular ridges and dark folds.
  const sx=Math.round(mirror(t+.08*Math.sin(phase))*(sample.w-1));
  const sy=Math.round(mirror(z<0?(z+lip)/Math.max(lip,1)*.5:(z/Math.max(length,1))*.42+.5)*(sample.h-1));
  const k=(sy*sample.w+sx)*4;
  const sideShade=face==="x"?.68:.54;
  const folds=.12*Math.sin(39*t+phase)+.06*Math.sin(81*t+phase);
  const shine=.23*gauss(t,.22+.025*Math.sin(phase)-.014,.016)+.22*gauss(t,.51+.035*Math.cos(phase)-.022,.023)+.13*gauss(t,.76-.03*Math.sin(phase)-.012,.013);
  const shade=z<0?.94:sideShade+folds+.18*(1-z/15);
  const rim=z>=0&&length-z<.7?.075:0;
  const rgb=[0,1,2].map(c=>Math.round(clamp(sample.data[k+c]*shade+(255-sample.data[k+c])*(z<0?shine*.45:shine+rim),0,255)));
  im.data.set([...rgb,Math.round(alpha*255)],(py*w4+px)*4);
 }
 return im;
}
const masters=ids.flatMap((id,i)=>["x","y"].map(face=>({id,face,im:makeFace(samples[i],i,face)})));
const variants={};
for(const density of [2,4]){
 const w=64*density,h=47*density,page=image(5*w,2*h),frames={};
 for(const [i,m] of masters.entries()){
  const f=down(m.im,4/density),x=i%5*w,y=Math.floor(i/5)*h;
  let facePixels=0,lipPixels=0;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   const X=(xx+.5)/density-32,Y=(yy+.5)/density-16,k=(yy*w+xx)*4;
   if(!allowed(X,Y,m.face))f.data.fill(0,k,k+4);
   if(f.data[k+3]){if(Y>=16-Math.abs(X)/2)facePixels++;else lipPixels++;}
  }
  assert(facePixels>0&&lipPixels>0,"empty face or lip "+m.id);
  put(page,f,x,y);
  frames["material-side/"+study.materials[m.id]+"/"+m.face]={page:0,x,y,width:w,height:h,anchor:{x:32*density,y:16*density},density};
 }
 const name="disgusting-faces-"+density+"x.png",bytes=png(page);
 writeFileSync(join(out,name),bytes);
 const base=read("combined-materials-"+density+"x-manifest.json"),combined={...base,pages:[...base.pages,{src:"./"+name,width:page.w,height:page.h}],frames:{...base.frames}};
 for(const [slot,f] of Object.entries(frames)){assert(!Object.hasOwn(combined.frames,slot));combined.frames[slot]={...f,page:base.pages.length};}
 assert.equal(Object.keys(combined.frames).length,516);
 writeFileSync(join(out,"combined-faces-"+density+"x-manifest.json"),JSON.stringify(combined,null,2)+"\n");
 variants[density]={sha256:sha(bytes),frames};
}
writeFileSync(join(out,"face-study.json"),JSON.stringify({version:1,masterSha256:sha(masterBytes),variants},null,2)+"\n");
const terrain=read("manifest.json"),mat=read("disgusting-materials-4x-manifest.json");
const data={terrain:terrain.frames,material:mat.frames,faces:variants[4].frames,grounds,layers:ids,labels,images:Object.fromEntries([["terrain","substrates.png"],["material","disgusting-materials-4x.png"],["faces","disgusting-faces-4x.png"]].map(([k,name])=>[k,"data:image/png;base64,"+readFileSync(join(out,name)).toString("base64")]))};
const template=readFileSync(join(here,"disgusting-faces-preview.html"),"utf8");
assert.equal(template.split("__ATLAS_DATA__").length,2);
writeFileSync(join(out,"disgusting-faces-preview.html"),template.replace("__ATLAS_DATA__",()=>JSON.stringify(data)));
console.log("Five paired face textures; 10 slots at each HD density; 516 combined frames.");
