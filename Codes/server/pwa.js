// ملفات التطبيق (PWA): المانيفست والـ Service Worker والأيقونات
const zlib = require('zlib');

const MANIFEST = JSON.stringify({
  name: 'أنمي ستريم',
  short_name: 'أنمي ستريم',
  description: 'شاهد الأنمي وحدك أو مع أصحابك',
  start_url: '/',
  scope: '/',
  display: 'fullscreen',
  display_override: ['fullscreen', 'standalone'],
  orientation: 'any',
  dir: 'rtl',
  lang: 'ar',
  background_color: '#07080d',
  theme_color: '#07080d',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
});

const SW = [
  "self.addEventListener('install',()=>self.skipWaiting());",
  "self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));",
  "self.addEventListener('fetch',e=>{",
  "  if(e.request.mode==='navigate'){",
  "    e.respondWith(fetch(e.request).catch(()=>new Response('لا يوجد اتصال بالإنترنت',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));",
  "  }",
  "});"
].join('\n');

function makeIcon(n) {
  const crcTable = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1;
    crcTable[i] = c >>> 0;
  }
  const crc32 = buf => {
    let c = 0xFFFFFFFF;
    for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };

  const A = [0.38 * n, 0.27 * n], B = [0.38 * n, 0.73 * n], C = [0.76 * n, 0.5 * n];
  const side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  const inTri = (x, y) => {
    const d1 = side(A, B, x, y), d2 = side(B, C, x, y), d3 = side(C, A, x, y);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };

  const raw = Buffer.alloc(n * (n * 4 + 1));
  let o = 0;
  for (let y = 0; y < n; y++) {
    raw[o++] = 0;
    for (let x = 0; x < n; x++) {
      const t = (x + y) / (2 * n);
      let r = 139 + (34 - 139) * t, g = 92 + (211 - 92) * t, b = 246 + (238 - 246) * t;
      let hit = 0;
      for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
        if (inTri(x + (sx + 0.5) / 3, y + (sy + 0.5) / 3)) hit++;
      }
      const a = hit / 9;
      r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a;
      raw[o++] = r; raw[o++] = g; raw[o++] = b; raw[o++] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}
const ICON192 = makeIcon(192);
const ICON512 = makeIcon(512);

module.exports = { ICON192, ICON512, MANIFEST, SW };
