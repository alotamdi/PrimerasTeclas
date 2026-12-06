// Genera los PNG del icono (web y Android) a partir de las mismas formas que icon.svg. Sin dependencias.
import fs from 'node:fs';
import zlib from 'node:zlib';

const BG = [0x62, 0x36, 0xe8], WHITE = [255, 255, 255], BLACK = [0x15, 0x11, 0x2e];
const RECTS = [
  [116, 136, 84, 240, 10, WHITE], [214, 136, 84, 240, 10, WHITE], [312, 136, 84, 240, 10, WHITE],
  [178, 136, 58, 140, 6, BLACK], [276, 136, 58, 140, 6, BLACK],
];
const inside = (x, y, [rx, ry, w, h, r]) => {
  if (x < rx || y < ry || x > rx + w || y > ry + h) return false;
  const cx = Math.max(rx + r, Math.min(x, rx + w - r)), cy = Math.max(ry + r, Math.min(y, ry + h - r));
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};
const colorAt = (x, y) => { let c = BG; for (const r of RECTS) if (inside(x, y, r)) c = r[5]; return c; };

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const head = Buffer.alloc(4); head.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(body));
  return Buffer.concat([head, body, tail]);
};

function png(size) {
  const S = 4, raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1); raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const c = colorAt(((x + (i + 0.5) / S) * 512) / size, ((y + (j + 0.5) / S) * 512) / size);
        sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2];
      }
      for (let k = 0; k < 3; k++) raw[row + 1 + x * 3 + k] = Math.round(sum[k] / (S * S));
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const root = new URL('..', import.meta.url);
const out = { 'icon-192.png': 192, 'icon-512.png': 512, 'android/res/mipmap-mdpi/ic_launcher.png': 48, 'android/res/mipmap-hdpi/ic_launcher.png': 72,
  'android/res/mipmap-xhdpi/ic_launcher.png': 96, 'android/res/mipmap-xxhdpi/ic_launcher.png': 144, 'android/res/mipmap-xxxhdpi/ic_launcher.png': 192 };
for (const [file, size] of Object.entries(out)) fs.writeFileSync(new URL(file, root), png(size));
console.log('Iconos generados:', Object.keys(out).length);
