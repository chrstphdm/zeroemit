// Original Zero Emit pixel art. Node standard library only; no external assets.
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {deflateSync} from "node:zlib";
const out=process.argv[2]??".zeroemit/terrain-pack";
mkdirSync(out,{recursive:true});
const palette={
 sand:{top:["#d8bf83","#e0c88e","#d5b97a","#e3ca91"],left:"#b09059",right:"#927347",dark:"#ab8d5b",light:"#f4e0ab"},
 clay:{top:["#b37c58","#ba845e","#ae7654","#be8761"],left:"#926044",right:"#754a38",dark:"#79503e",light:"#d6a17a"},
 rock:{top:["#929b9d","#9ca5a6","#899395","#a0a9aa"],left:"#727e81",right:"#535f65",dark:"#5a676d",light:"#c1c8c6"},
 marsh:{top:["#648f88","#6c988c","#5c8581","#70968c"],left:"#567060",right:"#3e5954",dark:"#3f6861",light:"#b2c7a1"},
 urban:{top:["#a5a9ae","#afb2b6","#9ca2a7","#b1b5b8"],left:"#797e83",right:"#5a626b",dark:"#747b84",light:"#d1d4d4"},
};
const ids=Object.keys(palette), W=80,H=64,ax=40,ay=20,cols=16;
const rgb=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16));
const blend=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const c=(p,k)=>rgb(p[k]);
const hash=(x,y,n)=>{let h=Math.imul(x+41,374761393)^Math.imul(y+71,668265263)^Math.imul(n+7,1274126177);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;};
function image(w,h){return {w,h,data:Buffer.alloc(w*h*4)};}
function pixel(im,x,y,col){if(x<0||y<0||x>=im.w||y>=im.h)return;let i=(y*im.w+x)*4;im.data.set([...col,255],i);}
function copy(dst,src,x,y){for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++){const k=(j*src.w+i)*4;if(src.data[k+3])pixel(dst,x+i,y+j,src.data.subarray(k,k+3));}}
function uv(x,y){return [(y/16+x/32+1)/2,(y/16-x/32+1)/2];}
function inside(u,v){return u>=0&&u<1&&v>=0&&v<1;}
function surface(id,n,x,y,u,v){
 const p=palette[id],base=rgb(p.top[n]),dark=c(p,"dark"),light=c(p,"light");
 const a=Math.floor(u*32),b=Math.floor(v*32),h=hash(a,b,n);
 if(id==="sand"){
   if(h%17===0)return blend(base,dark,.65);
   if(h%19===0)return blend(base,light,.8);
   // Subtle small wind ripples, not a crop texture.
   if((b+Math.floor(a/7)+n*2)%12===0&&a%9<5)return blend(base,light,.42);
 }else if(id==="clay"){
   // Irregular Voronoi cracks, with a second light edge on one side.
   let first=Infinity,second=Infinity,which=0;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
     const gx=Math.floor(a/9)+i,gy=Math.floor(b/9)+j,k=hash(gx,gy,n);
     const dx=a-(gx*9+2+k%6),dy=b-(gy*9+2+(k>>>8)%6),d=dx*dx+dy*dy;
     if(d<first){second=first;first=d;which=k;}else if(d<second)second=d;
   }
   if(second-first<8)return blend(base,dark,.78);
   if(second-first<15)return blend(base,light,.42);
   return blend(base,which%2?light:dark,.08+(which%5)*.018);
 }else if(id==="rock"){
   // Broad angular fractures, layered slab highlights.
   const row=Math.floor(b/8),shift=(row%2)*5+(n%2)*2,aa=(a+shift)%12;
   if(b%8===0||aa===0)return blend(base,dark,.85);
   if(b%8===1||aa===1)return blend(base,light,.65);
   return blend(base,hash(Math.floor((a+shift)/12),row,n)%2?dark:light,.16);
 }else if(id==="marsh"){
   // Shallow water with irregular saturated soil islands and reed stubs.
   const island=(Math.sin((a+n*3)*.26)+Math.cos((b-n)*.34)+Math.sin((a+b)*.15))>1.15;
   if(island){
     const soil=rgb("#7d9062");
     if(h%13===0)return rgb("#3c654b");
     if(h%11===0)return rgb("#b6be77");
     return blend(soil,base,.24);
   }
   if((b+Math.floor(a/5))%9===0&&a%11<7)return blend(base,light,.66);
   if(h%29===0)return blend(base,dark,.55);
 }else if(id==="urban"){
   // Regular rectangular pavers and continuous curb stripe.
   if(a<3||b<3)return (a===2||b===2)?dark:light;
   const row=Math.floor((b-3)/6),aa=(a-3+(row%2)*5)%10;
   if((b-3)%6===0||aa===0)return dark;
   if((b-3)%6===1||aa===1)return blend(base,light,.65);
   return blend(base,hash(Math.floor((a+row*5)/10),row,n)%2?light:dark,.12);
 }
 return blend(base,h%2?light:dark,(h%5)*.009);
}
function ground(id,n,edges,grid){
 const im=image(W,H),p=palette[id];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const X=x-ax+.5,Y=y-ay+.5;
   if(X>=-32&&X<32){
     const front=16-Math.abs(X)/2;
     if(Y>=front&&Y<front+15&&((X<0&&(edges&1))||(X>=0&&(edges&2)))){
       const side=c(p,X<0?"left":"right"),h=hash(x,y,n);
       pixel(im,x,y,blend(side,c(p,"dark"),Y>front+13?.26:h%13===0?.14:0));
     }
   }
   const [u,v]=uv(X,Y);
   if(inside(u,v)){
     let color=surface(id,n,X,Y,u,v);
     if(grid&&Math.min(u,v,1-u,1-v)<.035)color=blend(color,c(p,"dark"),.45);
     pixel(im,x,y,color);
   }
 }
 return im;
}
const profiles=[[0,2,2,3,2,4,3,2,0],[0,2,3,2,4,3,2,2,0],[0,3,2,4,3,2,3,2,0]];
function transition(id,other,dir,n){
 const im=image(W,H),a=rgb(palette[id].top[0]),b=rgb(palette[other].top[0]),profile=profiles[n];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const [u,v]=uv(x-ax+.5,y-ay+.5);if(!inside(u,v))continue;
   const t=dir%2===0?v:u,depth=[u,v,1-u,1-v][dir];
   const i=Math.min(7,Math.floor(t*8)),f=t*8-i;
   const w=Math.min((profile[i]*(1-f)+profile[i+1]*f)/24,t,1-t,.17);
   if(depth<w)pixel(im,x,y,blend(a,b,depth<w*.42?.5:.23));
 }
 return im;
}
// Discreet decor (ADR 0021, 2026-12-14 amendment, #83): small original props per terrain.
// Drawn as ground decals under stains, kept off the tile centre (stain slots) and off the left
// corner (host threshold marker). No pollutant shapes or colours: no black sheen, silver grey,
// violet, pink confetti or white foam; no character, animal, machine or building.
const props={
 drygrass:{rows:["...a...","a..a.b.",".a.ab.b","..bab..","b.bab.a",".bcbcb.","..ccc.."],pal:{a:"#b59b48",b:"#8f7a36",c:"#6e5c2e"}},
 tuft:{rows:["a.b","bab",".c."],pal:{a:"#b59b48",b:"#8f7a36",c:"#6e5c2e"}},
 pebbles:{rows:[".de...","deed.e","feedde",".fff.f"],pal:{d:"#b0906a",e:"#c7ab84",f:"#836a4c"}},
 clod:{rows:[".gh..","gghhg","ggggi",".iii."],pal:{g:"#8a5a3e",h:"#a36a48",i:"#5f3b2b"}},
 shrub:{rows:[".k.j.k.","kjkjkjk","jkkjkkj",".kjkjk.","..lll.."],pal:{j:"#8a9a4a",k:"#6a7a38",l:"#5f3b2b"}},
 shortgrass:{rows:["j.j.j","jkjkj",".kkk."],pal:{j:"#86a04a",k:"#5f7a35"}},
 stone:{rows:[".mm..","mllm.","llllm","lllll",".nnn."],pal:{l:"#7a6f62",m:"#9a8e7c",n:"#4f473f"}},
 boulder:{rows:["..mmm..",".mmllm.","mllllll","llllllm","lllllln",".nnnnn."],pal:{l:"#7a6f62",m:"#9a8e7c",n:"#4f473f"}},
 lichen:{rows:["o.p.o.",".oop..","p.o.op",".p.o.."],pal:{o:"#b8b24a",p:"#c98b3a"}},
 reeds:{rows:["q...q.","q.q.q.","s.q.s.q","s.s.s.s","s.s.s.s","s.s.s.s","sts.s.s","s.t.st.",".ttttt."],pal:{q:"#7b5530",s:"#5f8a3e",t:"#3f6a35"}},
 reedtuft:{rows:["s.s.s","sss.s",".tts."],pal:{s:"#6f9a4a",t:"#3f6a35"}},
 lily:{rows:[".rr.r","rrrrr",".rr.."],pal:{r:"#4f7f45"}},
 bollard:{rows:[".u.","www","uuu","wxw","wxw","xxx"],pal:{u:"#d6a531",w:"#3f6b5a",x:"#2b4a3f"}},
 tree:{rows:["...zzz...","..zzyzzz.",".zzyyyzzA","zzyyyyyAA","zyyyyyAAA",".yyyyAAA.","..yyAAA..","....B....","....B....","...CBC..."],pal:{z:"#6aa356",y:"#4f8a46",A:"#386a34",B:"#6b4a2b",C:"#6d747b"}},
 crackgrass:{rows:["j.j.j","jkjkj"],pal:{j:"#86a04a",k:"#5f7a35"}},
};
const decorSet={
 sand:[["drygrass","pebbles","tuft"],["pebbles","tuft"],["drygrass","tuft","tuft"],["tuft","drygrass"],["pebbles","drygrass","tuft","pebbles"],["drygrass","pebbles"]],
 clay:[["shrub","clod"],["shortgrass","clod","shortgrass"],["clod","shrub","shortgrass"],["clod","clod","shortgrass"],["shortgrass","shrub","clod","shortgrass"],["shrub","shortgrass"]],
 rock:[["boulder","lichen"],["lichen","stone","stone"],["stone","boulder","lichen"],["stone","lichen"],["lichen","boulder","stone","lichen"],["boulder","stone"]],
 marsh:[["reeds","lily"],["reedtuft","reeds","lily"],["lily","reedtuft","reeds"],["reeds","reedtuft"],["reedtuft","reeds","lily","reedtuft"],["reeds","reeds","lily"]],
 urban:[["tree","crackgrass"],["bollard","bollard","crackgrass"],["crackgrass","bollard"],["bollard","crackgrass","bollard"],["crackgrass","tree"],["bollard","bollard","bollard"]],
};
// Ground contact points relative to the tile centre. The left corner (threshold marker) and the
// centre (stain slots) stay free; a stain drawn later always sits on top anyway.
const spots=[[21,1],[13,-6],[3,-11],[-7,-9],[-5,11],[13,7]];
const DAX=40,DAY=28;
function decor(id,k){
 const im=image(W,H),items=decorSet[id][k].map((name,i)=>({name,spot:spots[(k+i*2)%spots.length]}));
 for(const {name,spot:[sx,sy]} of items.sort((a,b)=>a.spot[1]-b.spot[1])){
   const {rows,pal}=props[name],w=rows[0].length,x0=DAX+sx-Math.floor(w/2),y0=DAY+sy-rows.length+1;
   rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!==".")pixel(im,x0+i,y0+j,rgb(pal[ch]));}));
 }
 return im;
}
function crc32(buf){let c=0xffffffff;for(const byte of buf){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc]);}
function png(im){const header=Buffer.alloc(13);header.writeUInt32BE(im.w,0);header.writeUInt32BE(im.h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((im.w*4+1)*im.h);for(let y=0;y<im.h;y++)im.data.copy(raw,y*(im.w*4+1)+1,y*im.w*4,(y+1)*im.w*4);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);}
const DECOR_VARIANTS=6,frames={},atlas=image(cols*W,Math.ceil((400+ids.length*DECOR_VARIANTS)/cols)*H);
let count=0;
function add(name,im,anchor={x:ax,y:ay}){const x=count%cols*W,y=Math.floor(count/cols)*H;copy(atlas,im,x,y);frames[name]={page:0,x,y,width:W,height:H,anchor};count++;return frames[name];}
for(const id of ids)for(let n=0;n<4;n++)for(let e=0;e<4;e++)for(let g=0;g<2;g++)add("ground/ze-"+id+"/"+n+"/"+e+"/"+g,ground(id,n,e,g));
for(const id of ids)for(const other of ids)if(id!==other)for(let d=0;d<4;d++)for(let n=0;n<3;n++)add("transition/ze-"+id+"/ze-"+other+"/"+d+"/"+n,transition(id,other,d,n));
// The engine asks decor/<family>/<0..96>/<0|1>: provide every slot, so none falls back to reference art.
for(const id of ids)for(let k=0;k<DECOR_VARIANTS;k++){
 const frame=add("decor/ze-"+id+"/"+k+"/1",decor(id,k),{x:DAX,y:DAY});
 for(let n=0;n<97;n++)for(const mode of [0,1])frames["decor/ze-"+id+"/"+n+"/"+mode]??=n%DECOR_VARIANTS===k?frame:undefined;
}
for(const name of Object.keys(frames))if(frames[name]===undefined)delete frames[name];
if(count!==400+ids.length*DECOR_VARIANTS||Object.keys(frames).length!==400+ids.length*97*2)throw Error("Incomplete atlas");
const bytes=png(atlas);writeFileSync(join(out,"substrates.png"),bytes);
const families={biomes:Object.fromEntries(ids.map(id=>["ze-"+id,id==="marsh"?"lac":"sol"]))};
const manifest={version:1,pages:[{src:"./substrates.png",width:atlas.w,height:atlas.h}],families,frames};
writeFileSync(join(out,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
// Contact sheet with 4 variants each and a mixed 5×3 continuous landscape.
const sheet=image(400,256);
for(let x=0;x<5;x++)for(let n=0;n<4;n++){copy(sheet,ground(ids[x],n,3,1),x*80,n*64);copy(sheet,decor(ids[x],n),x*80,n*64+ay-DAY);}
const mixed=image(300,185),cells=[];
for(let y=0;y<3;y++)for(let x=0;x<5;x++)cells.push({x,y,id:ids[(x+y)%5]});
for(const t of cells.sort((a,b)=>a.x+a.y-b.x-b.y)){
 const x=100+(t.x-t.y)*32,y=22+(t.x+t.y)*16,edges=(t.y===2?1:0)|(t.x===4?2:0);
 copy(mixed,ground(t.id,(t.x+t.y)%4,edges,0),x-ax,y-ay);
}
for(const t of cells)for(const [d,dx,dy] of [[0,-1,0],[1,0,-1],[2,1,0],[3,0,1]]){
 const q=cells.find(c=>c.x===t.x+dx&&c.y===t.y+dy);
 if(q&&q.id!==t.id)copy(mixed,transition(t.id,q.id,d,(t.x+t.y)%3),100+(t.x-t.y)*32-ax,22+(t.x+t.y)*16-ay);
}
for(const t of [...cells].sort((a,b)=>a.x+a.y-b.x-b.y))copy(mixed,decor(t.id,(t.x*3+t.y)%DECOR_VARIANTS),100+(t.x-t.y)*32-DAX,22+(t.x+t.y)*16-DAY);
const sheetBytes=png(sheet),mixedBytes=png(mixed);
writeFileSync(join(out,"contact-sheet.png"),sheetBytes);writeFileSync(join(out,"mixed-plot.png"),mixedBytes);
const url=b=>"data:image/png;base64,"+b.toString("base64");
writeFileSync(join(out,"preview.html"),'<!doctype html><html lang="fr"><meta charset="utf-8"><title>Zero Emit — terrains</title><style>body{background:#edf1f4;color:#1b2330;font:16px system-ui;max-width:1000px;margin:32px auto;padding:16px}img{image-rendering:pixelated;max-width:100%;height:auto}.labels{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;max-width:800px}section{background:white;padding:16px;margin:16px 0;border-radius:8px}h1{font-size:24px}</style><h1>Zero Emit — pack de terrains</h1><p>Planche réelle des sprites générés, agrandie ×2. Quatre variantes par terrain, avec leur décor discret.</p><section><div class="labels"><b>Sable</b><b>Argile</b><b>Roche</b><b>Marais</b><b>Urbain</b></div><img width="800" alt="Cinq colonnes de quatre variantes de terrains" src="'+url(sheetBytes)+'"></section><section><h2>Assemblage mixte</h2><img width="600" alt="Parcelle isométrique assemblant les cinq terrains" src="'+url(mixedBytes)+'"><p>Composition hors PixiJS, sans pollution, décor compris. La validation du rendu réel reste distincte.</p></section></html>');
console.log("Generated "+count+" frames, "+atlas.w+"x"+atlas.h+" PNG ("+bytes.length+" bytes).");
