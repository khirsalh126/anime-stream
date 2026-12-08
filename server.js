if (typeof fetch !== 'function') { console.error('محتاج Node 18 أو أحدث (fetch مش موجود). النسخة الحالية: ' + process.version); process.exit(1); }
// ===== السيرفر الرئيسي =====
// كل أجزاء السيرفر موجودة في Codes/server، وملفات الواجهة في Codes/css و Codes/js
const http = require('http');

const { PORT } = require('./Codes/server/config');
const { STATS } = require('./Codes/server/state');
const { MANIFEST, SW, ICON192, ICON512 } = require('./Codes/server/pwa');
const { authRoute } = require('./Codes/server/auth');
const { dbReady } = require('./Codes/server/db');
const { secApi, proxy, partyProxy } = require('./Codes/server/proxy');
const { wsAccept, attach } = require('./Codes/server/websocket');
const { sendPage, serveStatic } = require('./Codes/server/page');
const { downloadProxy } = require('./Codes/server/download');
const { apiFetch } = require('./Codes/server/local-api');
if (process.env.RENDER) require('./Codes/server/keepalive'); // يمنع النوم على Render

const handle = (req, res) => {
  STATS.requests++;
  const url = req.url || '/';
  const pth = url.split('?')[0];

  if (pth === '/q') return secApi(req, res);
  // صفحة فحص الاتصال بـ Algolia و Firestore: /diag?q=naruto
  if (pth === '/diag') {
    const q = new URL(url, 'http://x').searchParams.get('q') || 'naruto';
    return apiFetch('/diag?q=' + encodeURIComponent(q)).then(r => r.text()).then(t => {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify(JSON.parse(t), null, 2));
    }).catch(e => { res.writeHead(500); res.end(String(e.message)); });
  }
  if (pth === '/api/dl') return downloadProxy(req, res);
  if (url.startsWith('/api/')) { STATS.api++; return proxy(req, res); }
  if (pth.startsWith('/p/')) return partyProxy(req, res, pth);
  if (pth.startsWith('/auth/')) return authRoute(req, res, pth);
  if (pth.startsWith('/Codes/') && serveStatic(res, pth)) return;

  if (pth === '/manifest.webmanifest') {
    res.writeHead(200, { 'content-type': 'application/manifest+json; charset=utf-8' });
    return res.end(MANIFEST);
  }
  if (pth === '/sw.js') {
    res.writeHead(200, {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'no-cache',
      'service-worker-allowed': '/'
    });
    return res.end(SW);
  }
  if (pth === '/icon-192.png' || pth === '/icon-512.png') {
    res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' });
    return res.end(pth === '/icon-192.png' ? ICON192 : ICON512);
  }

  sendPage(res);
};

// نستنى تحميل قاعدة الحسابات قبل أول طلب (مهم بعد ما السيرفر يصحى من النوم)
const server = http.createServer((req, res) => { dbReady.then(() => handle(req, res)); });

server.on('upgrade', (req, socket) => {
  socket.on('error', () => {});
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') {
    socket.destroy();
    return;
  }
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + wsAccept(key) + '\r\n\r\n'
  );
  socket.setNoDelay(true);
  attach(socket);
});

// على Vercel بنصدّر الدالة بدل ما نفتح بورت، ولما يشتغل محلياً بـ node server.js بيفتح البورت عادي
if (require.main === module) server.listen(PORT, () => console.log('http://localhost:' + PORT));
module.exports = (req, res) => server.emit('request', req, res);
