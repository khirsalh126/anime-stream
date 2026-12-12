// تشغيل وتحميل الحلقات: يجرّب كل سيرفرات الجودة المختارة واحد ورا التاني لحد ما واحد يشتغل
//   التحميل: /api/dl?data=<animeId|episodeId>&q=<الجودة>&name=<اسم الملف>
//   التشغيل: /api/anime/<animeId>/episode/<episodeId>/stream?quality=<الجودة>
const { Readable } = require('stream');
const { UA } = require('./config');
const { apiFetch } = require('./local-api');
const { limit, sendJson } = require('./http-utils');
const { computeNormalizedJson, upJson } = require('./anime-api');
const { isPrivateHost, normalizeVideoUrl } = require('./links');

const TRY_TIMEOUT = 12000;          // أقصى وقت لانتظار رد كل رابط
const HEDGE_MS = 1800;              // لو الرابط ما ردّش في 1.8 ثانية نبدأ اللي بعده بالتوازي (من غير ما نقفل الأول)
const MAX_PAR = 3;                  // أقصى عدد روابط بتتجرب في نفس الوقت
const GOOD_TTL = 10 * 60000;        // نفتكر الرابط الشغال 10 دقايق (عشان التقديم في الفيديو ميعيدش التجربة)
const LIST_TTL = 5 * 60000;         // نفتكر قائمة السيرفرات 5 دقايق
const STREAM_RE = /^\/api\/anime\/([^/?]+)\/episode\/([^/?]+)\/stream(?:\?(.*))?$/;

const goodCache = new Map();        // key → { url, exp }
const listCache = new Map();        // key → { links, available, exp }

// كل الصيغ الممكنة للرابط الواحد (Pixeldrain له أكتر من شكل)
function variants(url) {
  const out = [url];
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'pixeldrain.com' || host === 'pixeldrain.net') {
      const m = u.pathname.match(/^\/(?:api\/file|u|d)\/([A-Za-z0-9]+)/);
      if (m) {
        const id = m[1];
        out.push('https://pixeldrain.com/api/file/' + id);
        out.push('https://pixeldrain.com/api/file/' + id + '?download');
        out.push('https://pixeldrain.net/api/file/' + id);
      }
    }
  } catch {}
  return [...new Set(out)];
}

// هل الرد ده فيديو فعلاً ولا صفحة خطأ؟
function looksLikeFile(up) {
  if (up.status !== 200 && up.status !== 206) return false;
  const ct = String(up.headers.get('content-type') || '').toLowerCase();
  if (/json|html|text\/plain|xml/.test(ct)) return false;
  return true;
}

// تحويل الجودة لرقم: "1080p" → 1080، "FHD" → 1080، "HD" → 720، "SD" → 480
function parseQuality(q) {
  const s = String(q == null ? '' : q).toUpperCase();
  const m = s.match(/\d{3,4}/);
  if (m) return Number(m[0]);
  if (/FHD|FULL\s*HD/.test(s)) return 1080;
  if (/HD/.test(s)) return 720;
  if (/SD/.test(s)) return 480;
  return 0;
}

function failPage(res, code, msg) {
  res.writeHead(code, { 'content-type': 'text/html; charset=utf-8' });
  res.end('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><h3 dir="rtl" style="font-family:sans-serif">' +
    String(msg).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</h3>');
}

function safeName(name) {
  let n = String(name || 'video').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
  if (!n) n = 'video';
  if (!/\.(mp4|mkv|webm|avi|mov)$/i.test(n)) n += '.mp4';
  return n;
}

// MediaFire بيرجع صفحة مش فيديو، فبنطلع منها رابط التحميل المباشر
function mediafireDirect(html) {
  const ok = v => /^https:\/\/download\d*\.mediafire\.com\//i.test(v);
  const s = String(html);
  for (const m of s.matchAll(/data-scrambled-url="([A-Za-z0-9+\/=]+)"/g)) {
    const v = Buffer.from(m[1], 'base64').toString('utf8');
    if (ok(v)) return v;
  }
  const m = s.match(/https:\/\/download\d*\.mediafire\.com\/[^"'\s<>\\]+/i);
  return m ? m[0].replace(/&amp;/g, '&') : null;
}

function isMediafirePage(url) {
  try {
    const u = new URL(url);
    return /^(www\.)?mediafire\.com$/i.test(u.hostname) && /^\/(file|file_premium|download)\//.test(u.pathname);
  } catch { return false; }
}

async function tryFetch(url, range) {
  let host = '';
  try { host = new URL(url).hostname; } catch { return null; }
  if (!host || isPrivateHost(host)) return null;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TRY_TIMEOUT);
  try {
    const headers = { 'User-Agent': UA, Accept: '*/*' };
    if (range) headers.Range = range;
    let up;
    if (isMediafirePage(url)) {
      // الصفحة من غير Range، وبعدين نطلب الملف نفسه
      up = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: ctrl.signal });
      if (/html/i.test(up.headers.get('content-type') || '')) {
        const direct = mediafireDirect(await up.text());
        if (!direct) { clearTimeout(timer); return null; }
        up = await fetch(direct, { headers, redirect: 'follow', signal: ctrl.signal });
      } else if (range) {
        try { up.body && up.body.cancel(); } catch {}
        up = await fetch(url, { headers, redirect: 'follow', signal: ctrl.signal });
      }
    } else {
      up = await fetch(url, { headers, redirect: 'follow', signal: ctrl.signal });
    }
    clearTimeout(timer);

    let finalHost = '';
    try { finalHost = new URL(up.url).hostname; } catch {}
    if (!finalHost || isPrivateHost(finalHost) || !looksLikeFile(up)) {
      try { up.body && up.body.cancel(); } catch {}
      return null;
    }
    return { up, ctrl };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

// قائمة كل سيرفرات الحلقة بالجودة المطلوبة
// aid و eid لازم يكونوا encoded (زي ما بيكونوا في الرابط)
async function getLinks(aid, eid, wantQ) {
  const key = aid + '|' + eid + '|' + wantQ;
  const hit = listCache.get(key);
  if (hit && hit.exp > Date.now()) return hit;

  const base = '/anime/' + aid + '/episode/' + eid;
  const qs = wantQ ? '?quality=' + wantQ + 'p' : '';
  let links = [];
  let available = [];
  let newApi = false;

  // 1) الـ API الجديد: كل السيرفرات بالجودة المختارة مرة واحدة
  try {
    const r = await apiFetch(base + '/links' + qs);
    const j = await r.json().catch(() => null);
    if (j && (j.success || Array.isArray(j.available_qualities))) {
      newApi = true;
      available = j.available_qualities || [];
      for (const x of (Array.isArray(j.results) ? j.results : [])) {
        if (!x) continue;
        for (const link of [...new Set([x.direct, x.original])]) {
          if (link) links.push({ quality: parseQuality(x.quality_num || x.quality), original: String(link).trim() });
        }
      }
    }
  } catch {}

  // 2) لو الـ API لسه قديم: Pixeldrain + /servers
  if (!newApi) {
    let data = '';
    try { data = decodeURIComponent(aid) + '|' + decodeURIComponent(eid); } catch {}
    try {
      const r = await computeNormalizedJson('/api/links?data=' + encodeURIComponent(data));
      if (r && r.status === 200) links = JSON.parse(r.body).links || [];
    } catch {}
    try {
      const j = await upJson(base + '/servers');
      for (const sv of (Array.isArray(j && j.servers) ? j.servers : [])) {
        if (!sv || !sv.link || sv.visible === false) continue;
        links.push({ quality: parseQuality(sv.quality), original: String(sv.link).trim() });
      }
    } catch {}
    available = [...new Set(links.map(l => l.quality).filter(Boolean))].sort((a, b) => b - a).map(q => q + 'p');
  }

  if (wantQ) links = links.filter(l => l.quality === wantQ);

  // الروابط الأصلية الأول (سيرفر مختلف لكل واحد)، وبعدين أشكالها البديلة
  const prim = [], extra = [];
  for (const l of links) {
    const b = normalizeVideoUrl(l.original || '');
    if (!b) continue;
    const vs = variants(b);
    if (!prim.includes(vs[0])) prim.push(vs[0]);
    for (const v of vs.slice(1)) if (!extra.includes(v)) extra.push(v);
  }
  const urls = [...prim, ...extra.filter(u => !prim.includes(u))];

  const out = { urls, servers: links.length, available, exp: Date.now() + LIST_TTL };
  if (urls.length) {
    if (listCache.size > 500) listCache.clear();
    listCache.set(key, out);
  }
  return out;
}

// يفتح أول مصدر شغال (الرابط اللي اشتغل آخر مرة الأول)
async function openSource(aid, eid, wantQ, range, tag) {
  const key = aid + '|' + eid + '|' + wantQ;
  const list = await getLinks(aid, eid, wantQ);
  if (!list.urls.length) return { list, hit: null, tried: 0 };

  const good = goodCache.get(key);
  const order = good && good.exp > Date.now()
    ? [good.url].concat(list.urls.filter(u => u !== good.url))
    : list.urls;

  const release = h => { try { h.up.body && h.up.body.cancel(); } catch {} try { h.ctrl.abort(); } catch {} };
  return new Promise(resolve => {
    let next = 0, active = 0, tried = 0, done = false, timer = null;
    const launch = () => {
      if (done) return;
      if (next >= order.length) {
        if (!active) { done = true; clearTimeout(timer); resolve({ list, hit: null, tried }); }
        return;
      }
      const url = order[next++];
      tried++; active++;
      tryFetch(url, range).then(hit => {
        active--;
        if (done) { if (hit) release(hit); return; }
        if (hit) {
          done = true; clearTimeout(timer);
          if (!good || good.url !== url) console.log(tag + ': ok', url);
          if (goodCache.size > 500) goodCache.clear();
          goodCache.set(key, { url, exp: Date.now() + GOOD_TTL });
          resolve({ list, hit, tried });
          return;
        }
        console.log(tag + ': failed', url);
        if (good && good.url === url) goodCache.delete(key);
        launch();
      });
      // لو التاني اتأخر، نبدأ اللي بعده بالتوازي بدل ما نستنى المهلة كلها
      clearTimeout(timer);
      if (active < MAX_PAR && next < order.length) timer = setTimeout(launch, HEDGE_MS);
    };
    launch();
  });
}

function pipeHit(res, hit, extraHeaders) {
  const out = Object.assign({ 'content-type': hit.up.headers.get('content-type') || 'video/mp4' }, extraHeaders);
  for (const h of ['content-length', 'content-range', 'accept-ranges']) {
    const v = hit.up.headers.get(h);
    if (v) out[h] = v;
  }
  res.writeHead(hit.up.status, out);
  if (!hit.up.body) return res.end();

  const stream = Readable.fromWeb(hit.up.body);
  res.on('close', () => { stream.destroy(); try { hit.ctrl.abort(); } catch {} });
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

// ===== التحميل =====
async function downloadProxy(req, res) {
  if (req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403); return res.end(); }
  if (!limit(req, 'dl', 60)) { res.writeHead(429); return res.end(); }

  const u = new URL(req.url, 'http://localhost');
  const data = u.searchParams.get('data') || '';
  const wantQ = parseQuality(u.searchParams.get('q'));
  const name = safeName(u.searchParams.get('name'));

  const cut = data.indexOf('|');
  if (cut <= 0) return failPage(res, 400, 'طلب غير صالح.');
  const aid = encodeURIComponent(data.slice(0, cut).trim());
  const eid = encodeURIComponent(data.slice(cut + 1).trim());

  const { list, hit, tried } = await openSource(aid, eid, wantQ, req.headers.range, 'download');
  if (!list.urls.length) {
    return failPage(res, 404, 'مفيش سيرفرات بجودة ' + wantQ + 'p لهذه الحلقة' +
      (list.available.length ? ' — الجودات المتاحة: ' + list.available.join('، ') : '') + '.');
  }
  if (!hit) {
    return failPage(res, 502, 'تعذر التحميل: كل سيرفرات جودة ' + (wantQ ? wantQ + 'p' : '') +
      ' فشلت (' + list.servers + ' سيرفر، ' + tried + ' محاولة). جرّب جودة تانية.');
  }
  pipeHit(res, hit, {
    'content-disposition': "attachment; filename=\"video.mp4\"; filename*=UTF-8''" + encodeURIComponent(name),
    'cache-control': 'no-store'
  });
}

// ===== التشغيل =====
// بيرجع true لو الرابط رابط تشغيل وتم الرد عليه
// بنقسّم الفيديو لقطع صغيرة: كل طلب Range بيتردّ عليه بقطعة قصيرة بدل اتصال طويل،
// عشان حدود وقت الدالة (Vercel) أو قطع الاتصال من المصدر مايوقفوش الفيديو في نص الحلقة
const CHUNK = 6 * 1024 * 1024;
function clampRange(h) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(String(h || '').trim());
  if (!m) return h;
  const start = Number(m[1]);
  const end = m[2] === '' ? Infinity : Number(m[2]);
  return 'bytes=' + start + '-' + Math.min(end, start + CHUNK - 1);
}

async function streamProxy(req, res, reqUrl) {
  const m = String(reqUrl || req.url).match(STREAM_RE);
  if (!m) return false;

  const wantQ = parseQuality(new URLSearchParams(m[3] || '').get('quality'));
  const { list, hit, tried } = await openSource(m[1], m[2], wantQ, clampRange(req.headers.range), 'stream');
  if (!hit) {
    console.log('stream: all failed (' + tried + ' tries, ' + list.servers + ' servers) at ' + (wantQ || 'any') + 'p');
    sendJson(res, 502, { error: 'no_working_source', quality: wantQ ? wantQ + 'p' : '', tried, available: list.available });
    return true;
  }
  pipeHit(res, hit, { 'cache-control': 'no-store' });
  return true;
}

module.exports = { downloadProxy, streamProxy };
