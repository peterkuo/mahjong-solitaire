// Original ivory Mahjong tile artwork on jade mat for Mahjong Solitaire (180, 192, 512 PNG).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function insideRoundRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.min(Math.max(x, rx + rad), rx + rw - rad);
  const cy = Math.min(Math.max(y, ry + rad), ry + rh - rad);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const tx = n * 0.215, ty = n * 0.135, tw = n * 0.54, th = n * 0.70, tr = n * 0.085;
  const shift = n * 0.05;
  const cx = tx + tw / 2;
  const cy = ty + th / 2;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let color = 0x294c3e; // calm jade table mat
      if (insideRoundRect(x, y, tx + shift, ty + shift * 1.15, tw, th, tr)) {
        color = 0x1a382c; // deep shadow / jade backing slab
      }
      if (insideRoundRect(x, y, tx + shift * 0.48, ty + shift * 0.55, tw, th, tr)) {
        color = 0xd6ceb8; // ceramic bevel rim
      }
      if (insideRoundRect(x, y, tx, ty, tw, th, tr)) {
        color = 0xfcf9f0; // warm ivory tile face
        // Crisp recessed inner jade frame
        if (
          insideRoundRect(x, y, tx + tw * 0.10, ty + th * 0.08, tw * 0.80, th * 0.84, tr * 0.65) &&
          !insideRoundRect(x, y, tx + tw * 0.135, ty + th * 0.11, tw * 0.73, th * 0.78, tr * 0.5)
        ) {
          color = 0xd9d2be;
        }
        // Stylized Red Dragon / 1-Dot emblem: crisp bold "中" geometry
        const barW = tw * 0.13;
        const boxW = tw * 0.56, boxH = th * 0.30;
        const bx = cx - boxW / 2, by = cy - boxH / 2 - th * 0.03;
        const stroke = tw * 0.085;
        const inRedBox =
          insideRoundRect(x, y, bx, by, boxW, boxH, tw * 0.03) &&
          !insideRoundRect(x, y, bx + stroke, by + stroke, boxW - stroke * 2, boxH - stroke * 2, tw * 0.01);
        const inStem = Math.abs(x - cx) <= barW / 2 && y >= cy - th * 0.33 && y <= cy + th * 0.33;
        if (inRedBox || inStem) color = 0xb92d27;
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('ICONS_OK');
