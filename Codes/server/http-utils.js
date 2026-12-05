// أدوات HTTP: قراءة الطلبات والرد بـ JSON وتحديد المعدل

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > max) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, code, obj) {
  if (res.headersSent) return;
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const RL = new Map();
function limit(req, tag, max) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const k = tag + '|' + ip, now = Date.now();
  let e = RL.get(k);
  if (!e || now > e.t) { e = { t: now + 60000, n: 0 }; RL.set(k, e); }
  return ++e.n <= max;
}
setInterval(() => { const n = Date.now(); for (const [k, e] of RL) if (n > e.t) RL.delete(k); }, 60000).unref();

function readRaw(req, max) {
  return new Promise((ok, no) => {
    let n = 0; const c = [];
    req.on('data', d => { n += d.length; if (n > max) { req.destroy(); no(new Error('big')); } else c.push(d); });
    req.on('end', () => ok(Buffer.concat(c)));
    req.on('error', no);
  });
}

module.exports = { limit, readBody, readRaw, sendJson };
