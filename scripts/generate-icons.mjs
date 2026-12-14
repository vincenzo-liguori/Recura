import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUTPUT_DIR = 'public';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function sdRoundRect(px, py, cx, cy, hw, hh, radius) {
  const dx = Math.abs(px - cx) - hw + radius;
  const dy = Math.abs(py - cy) - hh + radius;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function renderIcon(size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const scale = maskable ? 0.72 : 1.0;
  const bg = [0x25, 0x63, 0xeb];
  const fg = [0xff, 0xff, 0xff];

  for (let y = 0; y < size; y += 1) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0;
    for (let x = 0; x < size; x += 1) {
      const u = (((x + 0.5) / size - 0.5) / scale) * 512 + 256;
      const v = (((y + 0.5) / size - 0.5) / scale) * 512 + 256;

      const dRectStroke = Math.abs(sdRoundRect(u, v, 256, 264, 140, 128, 44)) - 14;
      const dHeaderLine = sdSegment(u, v, 116, 216, 396, 216) - 14;
      const dPinL = sdSegment(u, v, 188, 104, 188, 160) - 14;
      const dPinR = sdSegment(u, v, 324, 104, 324, 160) - 14;
      const dDot = Math.hypot(u - 256, v - 304) - 30;
      const dFg = Math.min(dRectStroke, dHeaderLine, dPinL, dPinR, dDot);

      const aa = 512 / size / scale;
      const alphaFg = Math.max(0, Math.min(1, 0.5 - dFg / aa));

      const idx = rowOff + 1 + x * 4;
      raw[idx] = Math.round(bg[0] * (1 - alphaFg) + fg[0] * alphaFg);
      raw[idx + 1] = Math.round(bg[1] * (1 - alphaFg) + fg[1] * alphaFg);
      raw[idx + 2] = Math.round(bg[2] * (1 - alphaFg) + fg[2] * alphaFg);
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUTPUT_DIR, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(OUTPUT_DIR, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(OUTPUT_DIR, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(OUTPUT_DIR, 'apple-touch-icon.png'), renderIcon(180, false));
console.log('Generated PWA PNG icons in public/');
