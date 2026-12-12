// الصفحة الرئيسية وملفات الواجهة الثابتة (Codes/CSS و Codes/js)
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./config');
const { skScript } = require('./security');

let HTML;
try {
  HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
} catch (e) {
  console.error('index.html غير موجود بجانب server.js:', e.message);
  HTML = '<meta charset="utf-8"><h2 dir="rtl">ملف index.html غير موجود بجانب server.js</h2>';
}

function sendPage(res) {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
  res.end(HTML.replace('<!--SK-->', () => skScript()));
}

// يسمح فقط بملفات الواجهة: /Codes/CSS/*.css و /Codes/js/*.js
// (ملفات Codes/server لا تُرسل للمتصفح أبداً)
const STATIC_RE = /^\/Codes\/(CSS\/[\w.-]+\.css|js\/[\w.-]+\.js|img\/[\w.-]+\.(?:gif|png|webp))$/;
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.gif': 'image/gif', '.png': 'image/png', '.webp': 'image/webp' };
const cache = new Map();

function serveStatic(res, pth) {
  const m = STATIC_RE.exec(pth);
  if (!m) return false;
  let body = cache.get(m[1]);
  if (body === undefined) {
    body = null;
    // يقبل اسم الفولدر بأي حالة أحرف (css أو CSS أو Css ...)
    const [dir, file] = m[1].split('/');
    try {
      const real = fs.readdirSync(path.join(ROOT, 'Codes')).find(d => d.toLowerCase() === dir.toLowerCase());
      if (real) body = fs.readFileSync(path.join(ROOT, 'Codes', real, file));
    } catch {}
    cache.set(m[1], body);
  }
  if (!body) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return true; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(m[1])], 'cache-control': 'no-cache' });
  res.end(body);
  return true;
}

module.exports = { sendPage, serveStatic };
