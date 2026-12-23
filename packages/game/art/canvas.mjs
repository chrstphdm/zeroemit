// Shared, deterministic drawing tools for the story illustrations.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

export function canvas(w, h, palette, seed = 252) {
  const pixels = new Uint8Array(w*h);
  const dot = (x,y,c) => { if (x>=0 && x<w && y>=0 && y<h) pixels[y*w+x]=c; };
  function box(x,y,width,height,c) {
    for (let j=y;j<y+height;j++) for(let i=x;i<x+width;i++) dot(i,j,c);
  }
  function line(x,y,endX,endY,c) {
    const n=Math.max(Math.abs(endX-x),Math.abs(endY-y),1);
    for(let i=0;i<=n;i++) dot(Math.round(x+(endX-x)*i/n),Math.round(y+(endY-y)*i/n),c);
  }
  // A fixed stipple for textures.
  let state=seed;
  function pick(n) { state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296); }

  function uint(n) {const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;}
  function chunk(type,data) {
    const bytes=Buffer.concat([Buffer.from(type),data]);
    return Buffer.concat([uint(data.length),bytes,uint(crc32(bytes))]);
  }
  function save(name, transparent = false) {
    const rows=Buffer.alloc((w+1)*h);
    for(let i=0;i<h;i++)rows.set(pixels.subarray(i*w,(i+1)*w),i*(w+1)+1);
    writeFileSync(new URL('../src/art/'+name+'.png', import.meta.url),Buffer.concat([
      Buffer.from('89504e470d0a1a0a','hex'),
      chunk('IHDR',Buffer.concat([uint(w),uint(h),Buffer.from([8,3,0,0,0])])),
      chunk('PLTE',Buffer.from(palette.join(''),'hex')),
      ...(transparent ? [chunk('tRNS',Buffer.from([0]))] : []),
      chunk('IDAT',deflateSync(rows,{level:9})),
      chunk('IEND',Buffer.alloc(0)),
    ]));
  }
  return { pixels, dot, box, line, pick, save };
}
