// Deterministic RGBA PNG routines from the V2 artwork compiler.
import assert from "node:assert/strict";
import {deflateSync,inflateSync} from "node:zlib";
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
function crc32(buf){let c=0xffffffff;for(const byte of buf){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc]);}
function image(w,h){return {w,h,data:Buffer.alloc(w*h*4)};}
function png(im){const header=Buffer.alloc(13);header.writeUInt32BE(im.w,0);header.writeUInt32BE(im.h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((im.w*4+1)*im.h);for(let y=0;y<im.h;y++)im.data.copy(raw,y*(im.w*4+1)+1,y*im.w*4,(y+1)*im.w*4);return Buffer.concat([signature,chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
// Deliberately narrow PNG reader: 8-bit RGBA, no interlace. Check chunk CRCs and exact dimensions.
function decode(buf){
 assert(buf.subarray(0,8).equals(signature),'PNG signature');let offset=8,w,h,ended=false,ids=[];
 while(offset+12<=buf.length){const size=buf.readUInt32BE(offset),end=offset+12+size;assert(end<=buf.length,'PNG truncated');const type=buf.toString('ascii',offset+4,offset+8),data=buf.subarray(offset+8,end-4);assert.equal(crc32(buf.subarray(offset+4,end-4)),buf.readUInt32BE(end-4),'PNG CRC');
  if(type==='IHDR'){assert.equal(size,13);w=data.readUInt32BE(0);h=data.readUInt32BE(4);assert(w>0&&h>0&&w<=4096&&h<=4096);assert.deepEqual([...data.subarray(8)],[8,6,0,0,0]);}
  if(type==='IDAT')ids.push(data);if(type==='IEND'){ended=true;break;}offset=end;
 }
 assert(ended&&w&&h&&ids.length);const stride=w*4,raw=inflateSync(Buffer.concat(ids),{maxOutputLength:(stride+1)*h});assert.equal(raw.length,(stride+1)*h);
 const im=image(w,h);const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];assert(f<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?im.data[i-4]:0,b=y?im.data[i-stride]:0,c=y&&x>=4?im.data[i-stride-4]:0;im.data[i]=(raw[y*(stride+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}}
 return im;
}
function crop(im,x,y,w,h){assert(x>=0&&y>=0&&x+w<=im.w&&y+h<=im.h);const result=image(w,h);for(let j=0;j<h;j++)im.data.copy(result.data,j*w*4,((y+j)*im.w+x)*4,((y+j)*im.w+x+w)*4);return result;}
function put(im,frame,x,y){assert(x>=0&&y>=0&&x+frame.w<=im.w&&y+frame.h<=im.h);for(let j=0;j<frame.h;j++)frame.data.copy(im.data,((y+j)*im.w+x)*4,j*frame.w*4,(j+1)*frame.w*4);}
// Preserve premultiplied colour while reducing alpha; prevents dark halos at the edges.
function down(im,div){assert(im.w%div===0&&im.h%div===0);const dst=image(im.w/div,im.h/div);for(let y=0;y<dst.h;y++)for(let x=0;x<dst.w;x++){let a=0,r=0,g=0,b=0;for(let j=0;j<div;j++)for(let i=0;i<div;i++){const k=((y*div+j)*im.w+x*div+i)*4,v=im.data[k+3];a+=v;r+=im.data[k]*v;g+=im.data[k+1]*v;b+=im.data[k+2]*v;}const d=(y*dst.w+x)*4;dst.data[d+3]=Math.round(a/(div*div));if(a&&dst.data[d+3]){dst.data[d]=Math.round(r/a);dst.data[d+1]=Math.round(g/a);dst.data[d+2]=Math.round(b/a);}}return dst;}

export {image,png,decode,crop,put,down};
