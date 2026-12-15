// Release candidate only: repack selected pixels, never ship experimental object pages.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {image,png,decode,crop,put,down} from "./rgba-png.mjs";
const source=resolve(process.argv[2]??".zeroemit/disgusting-v2");
const terrainDir=resolve(process.argv[3]??".zeroemit/terrain-pack-hd");
const out=resolve(process.argv[4]??".zeroemit/rc-hd");
mkdirSync(out,{recursive:true});
assert.equal(readdirSync(out).length,0,"output directory must be empty");
const read=(dir,name)=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const sourcePack=read(source,"combined-corners-4x-manifest.json");
const masks=read(source,"corner-study.json").masks;
assert.equal(masks.length,47);
const ids=["hydrocarbures","metaux","microplastiques","solvants","pfas"];
const approved=["sewer","fatberg","battery","electronics","rotten-food","stagnant-tire","leaking-pipe","chemical-jerrycan","fecal-waste","radioactive-drum","explosive-crate","biohazard-bin","sanitary-waste","diaper","toilet","biohazard-bag"];
const slots=[
 ...ids.flatMap(id=>["","/1","/2"].map(v=>"symbol/"+id+v)),
 ...approved.map(id=>"agent/ze-"+id),
 ...ids.flatMap(id=>masks.map(mask=>"material/ze-"+id+"/"+mask)),
 ...ids.flatMap(id=>["x","y"].map(face=>"material-side/ze-"+id+"/"+face))
];
assert.equal(slots.length,276);assert.equal(new Set(slots).size,slots.length);
const pages=new Map();
function sourceFrame(name){
 const f=sourcePack.frames[name];assert(f,name);assert.equal(f.density,4);
 if(!pages.has(f.page)){const p=sourcePack.pages[f.page],im=decode(readFileSync(join(source,p.src)));assert.deepEqual([im.w,im.h],[p.width,p.height]);pages.set(f.page,im);}
 return {f,im:crop(pages.get(f.page),f.x,f.y,f.width,f.height)};
}
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
const mirror=t=>1-Math.abs(2*Math.max(0,Math.min(1,t))-1);
const confetti=[[232,128,157],[229,192,83],[71,164,169],[138,166,91],[219,221,209],[116,126,180]];
function hash(a,b){let v=Math.imul(a+7,374761393)^Math.imul(b+11,668265263);v=Math.imul(v^(v>>>13),1274126177);return (v^(v>>>16))>>>0;}
function changeMaterial(name,im){
 const metal=/^(symbol\/metaux(?:\/|$)|material(?:-side)?\/ze-metaux\/)/.test(name);
 const plastic=/^(symbol\/microplastiques(?:\/|$)|material(?:-side)?\/ze-microplastiques\/)/.test(name);
 if(!metal&&!plastic)return im;
 const surface=name.startsWith("material/"),symbol=name.startsWith("symbol/");
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
  const k=(y*im.w+x)*4;if(!im.data[k+3])continue;
  const lum=(im.data[k]*.2126+im.data[k+1]*.7152+im.data[k+2]*.0722)/255;
  if(metal){
   // Continuous luminance transfer: opposite-edge pixels retain equality.
   const rgb=lum<.5?[46+308*lum,22+146*lum,12+62*lum]:[200+100*(lum-.5),95+244*(lum-.5),43+210*(lum-.5)];
   for(let c=0;c<3;c++)im.data[k+c]=clamp(rgb[c]);
   continue;
  }
  let u=(x+.5)/im.w,v=(y+.5)/im.h;
  if(surface){const a=2*u-1,b=2*v-1;u=mirror((a+b)/2+.5);v=mirror((b-a)/2+.5);}
  const gx=u*22,gy=v*22,i=Math.floor(gx),j=Math.floor(gy),h=hash(i,j);
  const dx=gx-i-.5,dy=gy-j-.5,angle=(h%12)*Math.PI/6;
  const X=dx*Math.cos(angle)+dy*Math.sin(angle),Y=-dx*Math.sin(angle)+dy*Math.cos(angle);
  const fragment=h%5!==0&&Math.abs(X)<.31&&Math.abs(Y)<.13+(h%3)*.035;
  if(fragment){
   const col=confetti[(h>>>8)%confetti.length],shade=Y<-.07?1.12:.9;
   for(let c=0;c<3;c++)im.data[k+c]=clamp(col[c]*shade);
  }else if(symbol){
   im.data.fill(0,k,k+4);
  }else{
   // Leave the connected dirt envelope intact, including the four-cell junctions.
   const gray=42+lum*72;
   im.data[k]=clamp(gray+12);im.data[k+1]=clamp(gray+4);im.data[k+2]=clamp(gray);
  }
 }
 return im;
}
// Original, unlabelled prop: deliberately do not copy ANY pixels from the rejected jerrycan.
function neutralCan(w,h){
 const im=image(w,h),scale=4;
 const shapes=[
  {p:[[7,32],[19,27],[34,33],[24,38],[10,36]],c:[46,42,33,125]},
  {p:[[8,10],[25,7],[32,13],[32,32],[16,38],[8,31]],c:[36,51,43,255]},
  {p:[[9,11],[24,9],[24,30],[16,36],[9,30]],c:[109,123,88,255]},
  {p:[[24,9],[31,14],[31,31],[24,34],[24,30]],c:[65,85,58,255]},
  {p:[[8,10],[17,5],[25,7],[32,13],[24,16]],c:[155,161,116,255]},
  {p:[[13,6],[17,2],[24,4],[25,8],[21,8],[21,6],[17,5],[16,8]],c:[51,66,47,255]},
  {p:[[25,9],[29,7],[32,9],[32,12],[29,14],[25,12]],c:[52,57,51,255]},
  {p:[[11,16],[22,14],[22,28],[16,32],[11,28]],c:[90,108,76,255]},
  {p:[[12,16],[21,15],[21,17],[12,19]],c:[145,153,108,255]},
  {p:[[12,27],[16,29],[21,26],[21,28],[16,32],[12,30]],c:[63,79,51,255]}
 ];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const X=(x+.5)/scale,Y=(y+.5)/scale,k=(y*w+x)*4;
  for(const {p,c} of shapes){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if((b>Y)!==(e>Y)&&X<(d-a)*(Y-b)/(e-b)+a)inside=!inside;}if(inside)im.data.set(c,k);}
  if(im.data[k+3]===255){const n=(hash(x,y)%13)-6;for(let c=0;c<3;c++)im.data[k+c]=clamp(im.data[k+c]+n);}
 }
 return im;
}
const masters=slots.map(name=>{
 const {f,im}=sourceFrame(name);
 const art=name==="agent/ze-chemical-jerrycan"?neutralCan(im.w,im.h):changeMaterial(name,im);
 assert(art.data.some((v,i)=>i%4===3&&v>0),name);return {name,f,art};
});
const report={version:1,approved,materialMasks:masks,sourceManifestSha256:sha(readFileSync(join(source,"combined-corners-4x-manifest.json"))),variants:{}};
for(const density of [2,4]){
 const terrain=read(terrainDir,"manifest-"+density+"x.json");
 assert.equal(terrain.pages.length,1);
 const terrainBytes=readFileSync(join(terrainDir,terrain.pages[0].src));
 assert.deepEqual([terrainBytes.readUInt32BE(16),terrainBytes.readUInt32BE(20)],[terrain.pages[0].width,terrain.pages[0].height]);
 const terrainName="rc-terrain-"+density+"x.png";copyFileSync(join(terrainDir,terrain.pages[0].src),join(out,terrainName));
 const pack={version:1,pages:[{...terrain.pages[0],src:"./"+terrainName}],frames:{...terrain.frames},families:{biomes:terrain.families.biomes,objects:Object.fromEntries(approved.map(id=>["ze-"+id,"plantes"]))}};
 // Fixed logical 68×52 slots with transparent gutters; bounded page sizes.
 const perPage=64,cols=8,cellW=68*density,cellH=52*density;
 for(let i=0;i<masters.length;i+=perPage){
  const group=masters.slice(i,i+perPage),page=image(cols*cellW,Math.ceil(group.length/cols)*cellH);
  const pageIndex=pack.pages.length;
  for(const [j,{name,f,art}] of group.entries()){
   assert(!Object.hasOwn(pack.frames,name),name);const frame=down(art,4/density);
   const x=(j%cols)*cellW+2*density,y=Math.floor(j/cols)*cellH+2*density;
   assert(frame.w<=cellW-4*density&&frame.h<=cellH-4*density,name);
   put(page,frame,x,y);pack.frames[name]={page:pageIndex,x,y,width:frame.w,height:frame.h,anchor:{x:f.anchor.x*density/4,y:f.anchor.y*density/4},density};
  }
  const name="rc-art-"+density+"x-"+pageIndex+".png";
  writeFileSync(join(out,name),png(page));pack.pages.push({src:"./"+name,width:page.w,height:page.h});
 }
 assert.equal(Object.keys(pack.frames).length,Object.keys(terrain.frames).length+276);
 writeFileSync(join(out,"manifest-"+density+"x.json"),JSON.stringify(pack,null,2)+"\n");
 report.variants[density]={frames:Object.keys(pack.frames).length,pages:pack.pages.map(p=>({src:p.src,width:p.width,height:p.height,sha256:sha(readFileSync(join(out,p.src)))}))};
}
writeFileSync(join(out,"rc-study.json"),JSON.stringify(report,null,2)+"\n");
console.log("RC: 276 approved art slots per density; isolated PNG pages; only explicitly selected object pixels copied.");
