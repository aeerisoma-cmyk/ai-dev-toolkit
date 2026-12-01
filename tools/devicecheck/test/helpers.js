import { deflateSync } from "node:zlib";
function crc(buf) { let c, crcv = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crcv ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcv = (crcv >>> 8) ^ c; } return (crcv ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
/** RGB PNG; fn(x,y)->[r,g,b]; filter byte 0 (none) or 1 (sub) */
export function makePng(w, h, fn, filter = 0) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const px = []; for (let x = 0; x < w; x++) px.push(...fn(x, y));
    const line = Buffer.from(px);
    if (filter === 1) for (let i = line.length - 1; i >= 3; i--) line[i] = (line[i] - line[i - 3]) & 255;
    rows.push(Buffer.concat([Buffer.from([filter]), line]));
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
