import { inflateSync } from "node:zlib";

/** Minimal PNG reader: 8-bit, non-interlaced, color types 0,2,4,6. */
export function decodePng(buf) {
  buf = Buffer.from(buf);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (buf.length < 33 || sig.some((b, i) => buf[i] !== b)) throw new Error("not a PNG");
  let pos = 8, width, height, depth, ctype, interlace;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      depth = data[8]; ctype = data[9]; interlace = data[12];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  if (depth !== 8 || interlace !== 0 || ![0, 2, 4, 6].includes(ctype)) {
    return { width, height, pixels: null };
  }
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[ctype];
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * ch;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= ch && y > 0 ? out[(y - 1) * stride + x - ch] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + x] = v & 255;
    }
  }
  return { width, height, channels: ch, pixels: out };
}

/** Image stats used by the offline reviewer. */
export function imageStats(png) {
  const { width, height, channels, pixels } = png;
  if (!pixels) return { width, height, analyzed: false };
  const counts = new Map();
  let n = 0, dark = 0;
  const step = Math.max(1, Math.floor((width * height) / 20000));
  for (let i = 0; i < width * height; i += step) {
    const o = i * channels;
    const r = pixels[o], g = channels >= 3 ? pixels[o + 1] : r, b = channels >= 3 ? pixels[o + 2] : r;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    counts.set(key, (counts.get(key) || 0) + 1);
    if (0.299 * r + 0.587 * g + 0.114 * b < 60) dark++;
    n++;
  }
  const top = Math.max(...counts.values());
  return { width, height, analyzed: true, dominantRatio: top / n, distinctColors: counts.size, darkRatio: dark / n };
}
