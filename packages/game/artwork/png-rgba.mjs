// Minimal RGBA PNG encoder (Node standard library only), shared by the artwork generators.
import { deflateSync } from "node:zlib";

const table = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([len, name, data, crc]);
}
/** im: {w, h, data: Uint8Array RGBA, non-premultiplied}. */
export function encodePNG(im) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(im.w, 0);
  header.writeUInt32BE(im.h, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = im.w * 4, raw = Buffer.alloc((stride + 1) * im.h);
  // Filter 1 (Sub) per row: smooth illustrated textures compress far better than with filter 0.
  for (let y = 0; y < im.h; y++) {
    const row = y * (stride + 1);
    raw[row] = 1;
    for (let i = 0; i < stride; i++) {
      const v = im.data[y * stride + i], left = i >= 4 ? im.data[y * stride + i - 4] : 0;
      raw[row + 1 + i] = (v - left) & 0xff;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
