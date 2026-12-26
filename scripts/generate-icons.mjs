import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Zero-dependency crisp Sunleaf Isle PNG + ICO + SVG icon generator
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function blend(dst, r, g, b, a = 1) {
  const ia = 1 - a;
  dst[0] = Math.round(dst[0] * ia + r * a);
  dst[1] = Math.round(dst[1] * ia + g * a);
  dst[2] = Math.round(dst[2] * ia + b * a);
  dst[3] = Math.round(Math.min(255, dst[3] + 255 * a));
}

function renderIconPng(size, roundMask = false) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0;
    const ny = (y + 0.5) / size; // 0..1
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5) / size; // 0..1
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const rad = Math.hypot(dx, dy);
      const px = [0, 0, 0, 0];

      // Clip mask (rounded square or circle)
      const inMask = roundMask
        ? rad <= 0.49
        : Math.max(Math.abs(dx) - 0.32, 0) ** 2 + Math.max(Math.abs(dy) - 0.32, 0) ** 2 <= 0.17 ** 2;
      if (!inMask) continue;

      // Sky-to-turquoise-sea backdrop gradient
      if (ny < 0.56) {
        const t = ny / 0.56;
        blend(px, Math.round(132 + t * 70), Math.round(212 + t * 28), Math.round(240 + t * 8), 1);
      } else {
        const t = (ny - 0.56) / 0.44;
        blend(px, Math.round(62 - t * 22), Math.round(201 - t * 55), Math.round(210 - t * 30), 1);
      }

      // Golden rising sun
      const sunD = Math.hypot(nx - 0.5, ny - 0.38);
      if (sunD <= 0.21) blend(px, 255, 204, 82, 1);
      else if (sunD <= 0.25) blend(px, 255, 232, 145, (0.25 - sunD) / 0.04 * 0.55);

      // Soft foam shoreline ring
      const islandD = Math.hypot((nx - 0.5) / 0.38, (ny - 0.64) / 0.18);
      if (islandD <= 1.12 && islandD > 0.96) blend(px, 245, 255, 255, 0.72);
      // Sand beach base
      if (islandD <= 1.0) blend(px, 240, 212, 146, 1);
      // Lush meadow dome
      const grassD = Math.hypot((nx - 0.5) / 0.32, (ny - 0.59) / 0.14);
      if (grassD <= 1.0) blend(px, 114, 189, 92, 1);

      // Cozy cream cottage + terracotta pitched roof
      if (nx >= 0.39 && nx <= 0.61 && ny >= 0.46 && ny <= 0.60) blend(px, 255, 242, 216, 1);
      // Warm glowing door
      if (nx >= 0.47 && nx <= 0.53 && ny >= 0.52 && ny <= 0.60) blend(px, 138, 86, 52, 1);
      // Tiny window
      if (nx >= 0.55 && nx <= 0.59 && ny >= 0.50 && ny <= 0.55) blend(px, 255, 214, 102, 1);
      // Pitched roof triangle
      if (ny >= 0.35 && ny <= 0.47 && Math.abs(nx - 0.5) <= ((ny - 0.35) / 0.12) * 0.15) {
        blend(px, 214, 92, 68, 1);
      }

      // Crisp cream border rim
      const isEdge = roundMask ? rad >= 0.455 : Math.abs(dx) >= 0.455 || Math.abs(dy) >= 0.455;
      if (isEdge) blend(px, 255, 246, 218, 0.92);

      const off = rowOff + 1 + x * 4;
      raw[off] = px[0]; raw[off + 1] = px[1]; raw[off + 2] = px[2]; raw[off + 3] = px[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
}

function makeIcoFromPng(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(1, 4); // 1 image
  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry[2] = 0; entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, pngBuf]);
}

const root = process.cwd();
const ensure = (p) => fs.mkdirSync(path.dirname(p), { recursive: true });

// 1. Web favicon.svg & icon-512.png
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#84d4f0"/><stop offset=".56" stop-color="#caeef8"/><stop offset=".561" stop-color="#3ec9d2"/><stop offset="1" stop-color="#228ca8"/></linearGradient></defs>
  <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#sky)" stroke="#fff6da" stroke-width="6"/>
  <circle cx="64" cy="49" r="26" fill="#ffcc52"/>
  <ellipse cx="64" cy="82" rx="48" ry="22" fill="#f0d492" stroke="#f5ffff" stroke-width="5"/>
  <ellipse cx="64" cy="76" rx="40" ry="17" fill="#72bd5c"/>
  <rect x="49" y="58" width="30" height="20" rx="2" fill="#fff2d8"/>
  <polygon points="44,60 64,43 84,60" fill="#d65c44"/>
  <rect x="59" y="66" width="8" height="12" fill="#8a5634"/>
  <rect x="69" y="63" width="6" height="6" fill="#ffd666"/>
</svg>`;
const svgPath = path.join(root, 'public', 'favicon.svg');
ensure(svgPath);
fs.writeFileSync(svgPath, svg);

const png512 = renderIconPng(512, false);
fs.writeFileSync(path.join(root, 'public', 'icon-512.png'), png512);

// 2. Electron Windows icon.png & icon.ico
const png256 = renderIconPng(256, false);
const ePngPath = path.join(root, 'electron', 'icon.png');
ensure(ePngPath);
fs.writeFileSync(ePngPath, png256);
fs.writeFileSync(path.join(root, 'electron', 'icon.ico'), makeIcoFromPng(png256, 256));

// 3. Android Capacitor launcher mipmaps
const mipmaps = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, px] of Object.entries(mipmaps)) {
  const dir = path.join(root, 'android', 'app', 'src', 'main', 'res', `mipmap-${density}`);
  if (!fs.existsSync(dir)) continue;
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), renderIconPng(px, false));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), renderIconPng(px, true));
}
console.log('ICONS_GENERATED_OK');
