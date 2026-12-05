// البروكسي: /q و /api/ و /p/
const crypto = require('crypto');
const { Readable } = require('stream');
const { limit, readRaw, sendJson } = require('./http-utils');
const { apiKey, scrub } = require('./security');
const { computeNormalizedJson, resolveTarget } = require('./anime-api');
const { AL, UA, UPSTREAM } = require('./config');
const { isPrivateHost } = require('./links');
const { rooms } = require('./state');
const { streamProxy } = require('./download');
const { apiFetch } = require('./local-api');

async function secApi(req, res) {
  const fail = c => { if (!res.headersSent) res.writeHead(c, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(''); };
  if (req.method !== 'POST') return fail(404);
  if (!limit(req, 'q', 150)) return fail(429);
  const sid = String(req.headers['x-s'] || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(sid)) return fail(401);

  let raw;
  try { raw = await readRaw(req, 4096); } catch { return fail(413); }

  let p;
  try {
    const buf = Buffer.from(raw.toString('utf8'), 'base64url');
    if (buf.length < 29) throw 0;
    const d = crypto.createDecipheriv('aes-256-gcm', apiKey(sid), buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(buf.length - 16));
    p = JSON.parse(Buffer.concat([d.update(buf.subarray(12, buf.length - 16)), d.final()]).toString('utf8')).p;
  } catch { return fail(401); }

  if (typeof p !== 'string' || p.length > 1500 || !/^\/api\/[^\s\\]*$/.test(p) || p.includes('..')) return fail(400);

  let status = 502, body = '{"error":"upstream_failed"}';
  try {
    const norm = await computeNormalizedJson(p);
    if (norm) {
      status = norm.status;
      body = scrub(norm.body);
    } else {
      const up = await apiFetch(p.replace(/^\/api(?=\/|\?|$)/, '') || '/');
      status = up.status;
      body = scrub(await up.text());
    }
  } catch (e) {
    console.error('upstream:', e.message);
  }

  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', apiKey(sid), iv);
  const enc = Buffer.concat([c.update(JSON.stringify({ s: status, b: body }), 'utf8'), c.final()]);
  res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(Buffer.concat([iv, enc, c.getAuthTag()]));
}

async function proxy(req, res) {
  if (req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403); return res.end(); }
  if (!limit(req, 'api', 1200)) { res.writeHead(429); return res.end(); }

  try {
    // تشغيل الحلقة: يجرّب كل سيرفرات الجودة لحد ما واحد يشتغل
    if (await streamProxy(req, res)) return;

    const norm = await computeNormalizedJson(req.url);
    if (norm) {
      return sendJson(res, norm.status, JSON.parse(scrub(norm.body)));
    }

    const t = await resolveTarget(req.url);

    // طلب بيانات (مش فيديو): من الـ API الداخلي
    if (!t.external) {
      const up = await apiFetch(t.path);
      res.writeHead(up.status, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(scrub(await up.text()));
    }
    const headers = t.external ? { 'User-Agent': UA, Accept: '*/*' } : { 'Accept-Language': AL, 'User-Agent': UA };
    if (req.headers.range) headers.Range = req.headers.range;

    const up = await fetch(t.url, { headers, redirect: 'follow' });
    if (t.external) {
      let host = '';
      try { host = new URL(up.url).hostname; } catch {}
      if (!host || isPrivateHost(host)) {
        try { up.body && up.body.cancel(); } catch {}
        res.writeHead(403); return res.end();
      }
    }

    const out = {};
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const v = up.headers.get(h);
      if (v) out[h] = v;
    }

    if (!t.external && /json|text|xml|mpegurl/i.test(out['content-type'] || '')) {
      const txt = scrub(await up.text());
      delete out['content-length']; delete out['content-range'];
      res.writeHead(up.status, out);
      return res.end(txt);
    }

    res.writeHead(up.status, out);
    if (!up.body) return res.end();

    const stream = Readable.fromWeb(up.body);
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (e) {
    console.error('upstream:', e.message);
    sendJson(res, 502, { error: 'upstream_failed' });
  }
}

async function partyProxy(req, res, pth) {
  let id = '';
  try { id = decodeURIComponent(pth.slice(3)).replace(/\/+$/, ''); } catch {}

  const room = rooms.get(id);
  if (!room || !room.url) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('not found');
  }

  const local = room.url.startsWith('/api/');

  // حلقة من الموقع: نفس طريقة التشغيل (يجرّب كل السيرفرات)
  if (local) {
    try { if (await streamProxy(req, res, room.url)) return; }
    catch { if (!res.headersSent) { res.writeHead(502, { 'content-type': 'text/plain' }); return res.end('bad'); } return; }
  }
  let target;
  try {
    const t = local ? await resolveTarget(room.url) : { url: room.url, external: true };
    if (!t.external) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not a video'); }
    target = t.url;
  }
  catch { res.writeHead(502, { 'content-type': 'text/plain' }); return res.end('bad'); }

  const headers = { 'User-Agent': UA, Accept: '*/*' };
  if (req.headers.range) headers.Range = req.headers.range;

  try {
    const up = await fetch(target, { headers, redirect: 'follow' });
    {
      let host = '';
      try { host = new URL(up.url).hostname; } catch {}
      if (!host || isPrivateHost(host)) {
        try { up.body && up.body.cancel(); } catch {}
        res.writeHead(403, { 'content-type': 'text/plain' });
        return res.end('forbidden');
      }
    }

    const out = {};
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const v = up.headers.get(h);
      if (v) out[h] = v;
    }

    res.writeHead(up.status, out);
    if (!up.body) return res.end();

    const stream = Readable.fromWeb(up.body);
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch {
    sendJson(res, 502, { error: 'upstream_failed' });
  }
}

module.exports = { partyProxy, proxy, secApi };
