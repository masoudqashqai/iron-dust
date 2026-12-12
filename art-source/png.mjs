// Minimal offline sprite exporter. Pass tightly packed RGBA8 rows.
import { deflateSync, crc32 } from 'node:zlib';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(tag, data) {
  const bytes = Buffer.concat([Buffer.from(tag), data]);
  return Buffer.concat([u32(data.length), bytes, u32(crc32(bytes))]);
}

export function png(width, height, rgba) {
  const stride = 4*width;
  if (rgba.length !== stride*height) throw Error('Unexpected image dimensions');
  const data = Buffer.alloc((stride+1)*height);
  for (let y=0; y<height; y++) {
    data.set(rgba.subarray(stride*y, stride*(y+1)), (stride+1)*y+1);
  }
  const header = Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(data)),
    chunk('IEND',Buffer.alloc(0)),
  ]);
}
