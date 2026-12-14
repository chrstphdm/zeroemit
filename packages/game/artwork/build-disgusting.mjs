// Original Zero Emit pixel art. Pure presentation, no gameplay or toxicity model.
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {deflateSync} from "node:zlib";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const out=process.argv[2]??".zeroemit/disgusting";
mkdirSync(out,{recursive:true});
const W=48,H=32,AX=24,AY=19;
const ids=["hydrocarbures","metaux","microplastiques","solvants","pfas"];
const rgba=s=>[...s.slice(1).match(/../g).map(x=>parseInt(x,16)),255];
const image=(w,h)=>({w,h,data:Buffer.alloc(w*h*4)});
function pixel(im,x,y,c){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=im.w||y>=im.h)return;im.data.set(typeof c==="string"?rgba(c):c,(y*im.w+x)*4);}
function poly(im,pts,c){
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   const [a,b]=pts[i],[d,e]=pts[j];
   if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;
  }
  if(inside)pixel(im,x,y,c);
 }
}
function oval(im,x,y,rx,ry,c){for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++)if(((i+.5-x)/rx)**2+((j+.5-y)/ry)**2<=1)pixel(im,i,j,c);}
function line(im,pts,c,w=1){for(let n=1;n<pts.length;n++){const [x,y]=pts[n-1],[a,b]=pts[n],d=Math.max(Math.abs(a-x),Math.abs(b-y),1);for(let i=0;i<=d;i++){const X=Math.round(x+(a-x)*i/d),Y=Math.round(y+(b-y)*i/d);for(let j=0;j<w;j++)for(let k=0;k<w;k++)pixel(im,X+j,Y+k,c);}}}
function hash(x,y,n){let h=Math.imul(x+41,374761393)^Math.imul(y+71,668265263)^Math.imul(n+7,1274126177);h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}
function speckle(im,n,colors,mod){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const h=hash(x,y,n);if(im.data[(y*W+x)*4+3]&&h%mod===0)pixel(im,x,y,colors[(h>>>8)%colors.length]);}}
const sludge=[[3,19],[7,15],[11,14],[13,10],[21,11],[26,8],[32,11],[37,10],[39,15],[45,17],[43,22],[37,22],[34,27],[27,25],[24,29],[17,25],[9,27],[9,23],[4,23]];
function oil(im,n){
 poly(im,sludge,"#111019");poly(im,[[6,19],[15,14],[22,14],[27,10],[34,14],[39,13],[42,18],[36,21],[33,24],[25,23],[22,26],[16,23],[9,24]],"#30334a");
 oval(im,22,18,14,5,"#20202d");oval(im,20,16,10,3,"#44445b");speckle(im,n,["#171622","#535160","#30334a"],9);
 for(const [x,y,rx,ry] of [[13,16,5,3],[30,14,6,3],[31,22,4,2]]){oval(im,x,y,rx,ry,"#100e17");oval(im,x,y-1,rx-1,Math.max(1,ry-1),"#4c4658");line(im,[[x-rx+1,y-1],[x-1,y-ry],[x+2,y-ry]],"#7fc8b8");}
 line(im,[[7,21],[13,20],[18,21],[23,19],[28,20]],"#85706e");line(im,[[7,20],[13,19],[18,20],[23,18]],"#83bba7");
 line(im,[[30,24],[34,25],[37,23],[41,22]],"#a9976c");oval(im,7,28,2,1,"#1d1b29");oval(im,42,26,2,1,"#30334a");
}
function metals(im,n){
 poly(im,[[4,22],[7,14],[13,13],[16,8],[23,12],[30,9],[39,12],[44,20],[37,26],[24,27],[14,24],[8,26]],"#383d45");
 speckle(im,n,["#59626e","#805547","#9e7155"],5);
 for(const [x,y,w,h] of [[8,18,9,10],[17,15,12,12],[29,19,10,10],[34,22,8,7],[20,23,9,7]]){
  poly(im,[[x,y],[x+w/2,y-h],[x+w,y-2],[x+w-1,y+3],[x+3,y+4]],"#414a56");
  poly(im,[[x,y],[x+w/2,y-h],[x+w/2+1,y+1],[x+3,y+3]],"#a9b5c8");
  poly(im,[[x+w/2,y-h],[x+w,y-2],[x+w/2+1,y+1]],"#778599");
  line(im,[[x+2,y-2],[x+w/2,y-h+1]],"#e1e6e9");
  line(im,[[x+2,y+2],[x+5,y+3],[x+w-1,y+1]],"#a87556");
 }
 line(im,[[7,24],[12,21],[16,25],[20,22]],"#b18966");oval(im,41,26,2,1,"#a9b5c8");
}
function plastics(im,n){
 poly(im,[[3,20],[9,14],[13,10],[22,13],[29,9],[34,14],[41,15],[45,21],[39,25],[31,25],[25,29],[16,24],[8,26]],"#3e293c");
 speckle(im,n,["#7b476b","#8e2f6c","#bf7a9e"],4);
 for(const [x,y] of [[8,16],[18,11],[30,15],[37,21],[13,23],[24,20]]){
  poly(im,[[x,y],[x+5,y-2],[x+9,y+1],[x+6,y+5],[x+1,y+3]],"#9b386f");
  line(im,[[x+1,y],[x+5,y-1],[x+8,y+1]],"#f38cc9",2);pixel(im,x+4,y+2,"#fbd0e1");
 }
 line(im,[[5,18],[9,12],[14,15],[13,20],[20,24],[26,17],[34,10],[40,14]],"#dd83b7",2);
 line(im,[[10,25],[16,19],[23,21],[27,14],[32,18],[38,25],[43,22]],"#f8b1d6");
 line(im,[[9,11],[15,9],[22,13],[27,11],[33,13]],"#7f677c");
 for(let i=0;i<18;i++){let x=4+hash(i,3,n)%40,y=10+hash(i,4,n)%17;if(im.data[(y*W+x)*4+3])pixel(im,x,y,["#f38cc9","#e8e1de","#626a80"][i%3]);}
}
function solvents(im,n){
 poly(im,sludge,"#38204b");poly(im,[[7,18],[11,14],[17,14],[24,11],[34,13],[41,17],[39,22],[33,24],[25,23],[21,26],[12,23]],"#733ca5");
 oval(im,25,18,14,5,"#b66cf4");speckle(im,n,["#572e78","#8b49bd","#dca3ff"],7);
 for(const [x,y,r] of [[13,19,4],[25,14,6],[35,19,5],[21,24,3]]){
  oval(im,x,y,r+1,Math.ceil(r*.62)+1,"#4b1f78");oval(im,x,y-1,r,Math.ceil(r*.72),"#a05bd4");oval(im,x-1,y-2,Math.max(1,r-2),Math.max(1,Math.floor(r*.45)),"#e8c1f6");line(im,[[x-r+1,y],[x-1,y+Math.ceil(r*.6)],[x+r-2,y+1]],"#502471");
 }
 line(im,[[25,5],[24,8],[27,10]],"#dca3ff");oval(im,36,7,2,2,"#b66cf4");oval(im,36,6,1,1,"#f5d9ff");
 line(im,[[7,24],[12,26],[18,25]],"#bba1cb");
}
function forever(im,n){
 poly(im,[[3,21],[6,14],[14,15],[19,10],[27,12],[33,7],[38,13],[44,16],[40,22],[43,26],[33,24],[28,29],[19,25],[12,27],[8,23]],"#244e50");
 poly(im,[[5,20],[12,16],[19,14],[25,15],[32,10],[38,15],[41,17],[36,21],[39,24],[29,23],[27,26],[18,22],[13,24]],"#83c7bd");
 speckle(im,n,["#366d6c","#c4f9ef","#5fa8a1","#dce9bd"],5);
 for(const pts of [[[6,20],[13,17],[18,18],[23,13],[28,17],[36,13],[42,16]],[[10,24],[16,20],[23,22],[28,18],[36,22],[41,24]],[[17,14],[21,10],[25,13],[30,11],[34,8]],[[20,25],[26,23],[28,27],[33,24]]]){
  line(im,pts,"#1f6262",2);line(im,pts.map(([x,y])=>[x,y-1]),"#c4f9ef");
 }
 for(const [x,y] of [[14,18],[28,16],[32,22],[22,21],[37,16]]){oval(im,x,y,3,2,"#e1f7e6");pixel(im,x,y,"#79b9ad");pixel(im,x+1,y,"#365c59");}
}
const painters=[oil,metals,plastics,solvents,forever];
function sprite(i,v){
 const im=image(W,H);painters[i](im,i*3+v);
 if(v===0)return im;
 const target=image(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;if(im.data[k+3])pixel(target,(v===1?W-1-x:x)+(v===2?(y%7===0?1:0):0),y,im.data.subarray(k,k+4));}
 return target;
}
function copy(dst,src,x,y){for(let j=0;j<src.h;j++)src.data.copy(dst.data,((y+j)*dst.w+x)*4,j*src.w*4,(j+1)*src.w*4);}
function crc32(buf){let c=0xffffffff;for(const byte of buf){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc]);}
function png(im){const header=Buffer.alloc(13);header.writeUInt32BE(im.w,0);header.writeUInt32BE(im.h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((im.w*4+1)*im.h);for(let y=0;y<im.h;y++)im.data.copy(raw,y*(im.w*4+1)+1,y*im.w*4,(y+1)*im.w*4);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);}
const atlas=image(5*W,3*H),frames={},hashes=new Set();
for(let i=0;i<5;i++)for(let v=0;v<3;v++){
 const im=sprite(i,v),name="symbol/"+ids[i]+(v?"/"+v:""),x=i*W,y=v*H;
 const pixels=im.data.filter((_,k)=>k%4===3&&im.data[k]>0).length;
 assert(pixels>=100&&pixels<W*H,name);const digest=createHash("sha256").update(im.data).digest("hex");assert(!hashes.has(digest),name);hashes.add(digest);
 copy(atlas,im,x,y);frames[name]={page:0,x,y,width:W,height:H,anchor:{x:AX,y:AY}};
}
const bytes=png(atlas),manifest={version:1,pages:[{src:"./disgusting.png",width:atlas.w,height:atlas.h}],frames};
writeFileSync(join(out,"disgusting.png"),bytes);writeFileSync(join(out,"disgusting-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
// Merge disjoint slots, shifting only external page indexes. Do not mutate either pack.
export function combinePacks(a,b){
 assert.equal(a.version,1);assert.equal(b.version,1);
 const pages=[...(a.pages??[]),...(b.pages??[])],combined={...a.frames};
 for(const [name,frame] of Object.entries(b.frames??{})){assert(!Object.hasOwn(combined,name),"Duplicate frame "+name);combined[name]={...frame,page:frame.page+(a.pages?.length??0)};}
 const families={};
 for(const kind of ["biomes","layers","objects"]){const fa=a.families?.[kind]??{},fb=b.families?.[kind]??{};for(const k of Object.keys(fb))assert(!Object.hasOwn(fa,k),"Duplicate family "+k);families[k]={...fa,...fb};}
 return {version:1,pages,families,frames:combined};
}
const terrain=JSON.parse(readFileSync(join(out,"manifest.json"),"utf8"));
const merged=combinePacks(terrain,manifest);
assert.equal(Object.keys(merged.frames).length,415);assert.equal(merged.pages.length,2);
writeFileSync(join(out,"combined-manifest.json"),JSON.stringify(merged,null,2)+"\n");
const terrainPng=readFileSync(join(out,"substrates.png")),uri=b=>"data:image/png;base64,"+b.toString("base64");
const T=terrain.pages[0],Z=3;
const labels=["Hydrocarbures","Métaux","Microplastiques","Solvants","Polluants éternels"],grounds=["sand","rock","urban","clay","marsh"];
function crop(frame,src,pw,ph,scale){return "background-image:var("+src+");background-size:"+pw*scale+"px "+ph*scale+"px;background-position:"+(-frame.x*scale)+"px "+(-frame.y*scale)+"px;width:"+frame.width*scale+"px;height:"+frame.height*scale+"px";}
function tile(i,amount,v=0){
 const ground=terrain.frames["ground/ze-"+grounds[i]+"/0/3/0"],f=frames["symbol/"+ids[i]+(v?"/"+v:"")];
 const base='<div class="tile" style="'+crop(ground,"--terrain",T.width,T.height,Z)+'">';
 const symbol=amount===0?"":'<div class="sprite" style="'+crop(f,"--pollution",atlas.w,atlas.h,Z)+';left:'+((ground.anchor.x-f.anchor.x)*Z)+'px;top:'+((ground.anchor.y-f.anchor.y)*Z)+'px;transform-origin:'+f.anchor.x*Z+'px '+f.anchor.y*Z+'px;transform:scale('+amount+')"></div>';
 return base+symbol+"</div>";
}
const rows=labels.map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+tile(i,1)+'</td><td>'+tile(i,.48)+'</td><td>'+tile(i,0)+'</td></tr>').join("");
const variants=labels.map((label,i)=>'<tr><th scope="row">'+label+'</th>'+[0,1,2].map(v=>'<td>'+tile(i,1,v)+'</td>').join("")+'</tr>').join("");
writeFileSync(join(out,"disgusting-preview.html"),'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Zero Emit — disgusting</title><style>:root{--terrain:url(''+uri(terrainPng)+'');--pollution:url(''+uri(bytes)+'')}body{background:#edf1f4;color:#1b2330;font:16px system-ui;max-width:1000px;margin:32px auto;padding:16px}h1{font-size:30px}h2{font-size:20px}table{border-collapse:collapse;width:100%;background:#fff;margin:16px 0}th,td{text-align:center;border-bottom:1px solid #d5dce3;padding:6px}th[scope=row]{text-align:left;width:170px;padding:12px}.tile{position:relative;margin:auto;image-rendering:pixelated;background-repeat:no-repeat}.sprite{position:absolute;background-repeat:no-repeat;image-rendering:pixelated}p{line-height:1.55}.note{font-size:14px;color:#4a5566} @media(max-width:850px){section{overflow:auto}table{min-width:900px}}</style><h1>Zero Emit / disgusting</h1><p>Exploration artistique : textures visqueuses, corrodées, enchevêtrées. Les formes sont fictives, non des signes diagnostiques de pollution.</p><section><h2>Le contraste de la restauration</h2><table><thead><tr><th>Polluant</th><th>Charge élevée</th><th>Charge réduite</th><th>État sans cette couche</th></tr></thead><tbody>'+rows+'</tbody></table><p class="note">Composition statique de sprites réels sur les terrains existants, à trois états d’exemple. La mise à l’échelle ne mesure pas un danger. Seules les données fournies peuvent changer l’état de la scène. Pas de rendu PixiJS dans cette planche.</p></section><section><h2>Trois variantes de chaque signature</h2><table><thead><tr><th>Polluant</th><th>V0</th><th>V1</th><th>V2</th></tr></thead><tbody>'+variants+'</tbody></table></section></html>');
console.log("15 original symbol frames; 415 composed frames; PNG and standalone preview generated.");
