// مصدر البيانات: البحث من Algolia، وتفاصيل الأنمي والحلقات والسيرفرات من Firestore
// (ده كان الـ API المنفصل khir123-khir، واتدمج هنا عشان الموقع ميحتاجش API برّه)

const PROJECT_ID = 'animewitcher-1c66d';
const ALGOLIA_APP_ID = process.env.ALGOLIA_APP_ID || 'TVNESH8OZY';
const ALGOLIA_API_KEY = process.env.ALGOLIA_API_KEY || '54098ae17637c217f486e6165c8a913c';
const ALGOLIA_HOST = 'https://' + ALGOLIA_APP_ID.toLowerCase() + '-dsn.algolia.net';
const INDEX_SERIES = 'series';
const INDEX_RECENT = 'recent';
const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT_ID + '/databases/(default)/documents';
const TIMEOUT = 25000;

// نفس الهيدرز اللي الـ API الأصلي بيبعتها (axios)
const BASE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 10; Mobile) Firefox/119.0',
  Accept: 'application/json,text/html,*/*'
};

// ===== كاش بسيط في الذاكرة =====
const cache = new Map();
function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.p;
  const p = fn().catch(e => { cache.delete(key); throw e; });
  if (cache.size > 2000) cache.clear();
  cache.set(key, { p, exp: Date.now() + ttl });
  return p;
}
// النتايج الفاضية متتخزنش (عشان لو الشبكة وقعت لحظة متفضلش النتيجة فاضية 2 دقيقة)
function cachedNonEmpty(key, ttl, fn) {
  return cached(key, ttl, fn).then(v => {
    if (!v || (Array.isArray(v) && !v.length)) cache.delete(key);
    return v;
  });
}

// ===== اتصال HTTP زي axios بالظبط: https + فك الضغط + تحويلات + بروكسي من متغيرات البيئة =====
const http = require('http');
const https = require('https');
const zlib = require('zlib');

function envProxyFor(host) {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || '';
  if (!proxy) return null;
  const no = String(process.env.NO_PROXY || process.env.no_proxy || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const h = host.toLowerCase();
  if (no.some(n => n === '*' || h === n.replace(/^\*?\./, '') || h.endsWith('.' + n.replace(/^\*?\./, '')))) return null;
  try { return new URL(proxy); } catch { return null; }
}

function tunnel(proxy, host, port) {
  return new Promise((resolve, reject) => {
    const headers = { Host: host + ':' + port };
    if (proxy.username) headers['Proxy-Authorization'] = 'Basic ' + Buffer.from(decodeURIComponent(proxy.username) + ':' + decodeURIComponent(proxy.password)).toString('base64');
    const req = (proxy.protocol === 'https:' ? https : http).request({
      host: proxy.hostname, port: proxy.port || (proxy.protocol === 'https:' ? 443 : 80),
      method: 'CONNECT', path: host + ':' + port, headers
    });
    req.on('connect', (res, socket) => {
      if (res.statusCode === 200) resolve(socket);
      else { socket.destroy(); reject(new Error('proxy CONNECT ' + res.statusCode)); }
    });
    req.on('error', reject);
    req.setTimeout(TIMEOUT, () => req.destroy(new Error('proxy timeout')));
    req.end();
  });
}

function rawRequest(method, url, headers, body, redirects) {
  return new Promise(async (resolve, reject) => {
    let u;
    try { u = new URL(url); } catch (e) { return reject(e); }
    const isHttps = u.protocol === 'https:';
    const port = Number(u.port) || (isHttps ? 443 : 80);
    const opts = { method, hostname: u.hostname, port, path: u.pathname + u.search, headers, servername: u.hostname };
    const proxy = isHttps ? envProxyFor(u.hostname) : null;
    if (proxy) {
      try { const socket = await tunnel(proxy, u.hostname, port); opts.socket = socket; opts.agent = false; }
      catch (e) { return reject(e); }
    }
    const req = (isHttps ? https : http).request(opts, res => {
      const loc = res.headers.location;
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && loc && redirects > 0) {
        res.resume();
        const next = new URL(loc, url).toString();
        const keep = res.statusCode === 307 || res.statusCode === 308;
        return rawRequest(keep ? method : 'GET', next, headers, keep ? body : null, redirects - 1).then(resolve, reject);
      }
      let stream = res;
      const enc = String(res.headers['content-encoding'] || '').toLowerCase();
      if (enc.includes('br')) stream = res.pipe(zlib.createBrotliDecompress());
      else if (enc.includes('gzip')) stream = res.pipe(zlib.createGunzip());
      else if (enc.includes('deflate')) stream = res.pipe(zlib.createInflate());
      const chunks = [];
      stream.on('data', c => chunks.push(c));
      stream.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
      stream.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(TIMEOUT, () => req.destroy(new Error('timeout')));
    if (body) req.write(body);
    req.end();
  });
}

// طلب HTTP يرجّع JSON (أو { _error, status, message } لو فشل) — نفس requestJSON في الـ API الأصلي
async function requestJSON(method, url, opts = {}) {
  const body = opts.data ? Buffer.from(JSON.stringify(opts.data)) : null;
  const headers = Object.assign({ 'Accept-Encoding': 'gzip, deflate, br' }, BASE_HEADERS, opts.headers || {});
  if (body) {
    if (!Object.keys(headers).some(k => k.toLowerCase() === 'content-type')) headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = body.length;
  }
  const short = url.split('?')[0];
  try {
    const r = await rawRequest(method, url, headers, body, 5);
    let data;
    try { data = JSON.parse(r.text); } catch { data = r.text; }
    if (r.status < 200 || r.status >= 300) {
      console.error('source: HTTP ' + r.status + ' ' + short + ' ' + String(typeof data === 'string' ? data : JSON.stringify(data)).slice(0, 200));
      return { _error: true, status: r.status, message: data };
    }
    return data;
  } catch (e) {
    console.error('source: ' + (e.code || e.message) + ' ' + short);
    return { _error: true, status: 500, message: e.code || e.message };
  }
}

// أي خطأ من Firestore غير 404 يبقى خطأ حقيقي (مش "غير موجود")
function failUnlessMissing(data) {
  if (data && data._error && data.status !== 404) {
    const e = new Error('Firestore HTTP ' + data.status);
    e.status = 502;
    throw e;
  }
}

// ===== تحويل بيانات Firestore لـ JSON عادي =====
function firestoreValue(v) {
  if (!v || typeof v !== 'object') return v;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('referenceValue' in v) return v.referenceValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(firestoreValue);
  if ('mapValue' in v) return firestoreDocumentToDict(v.mapValue.fields || {});
  return v;
}
function firestoreDocumentToDict(fields = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = firestoreValue(v);
  return out;
}

// ===== Algolia =====
async function algoliaQuery(indexName, body) {
  return requestJSON('POST', ALGOLIA_HOST + '/1/indexes/' + encodeURIComponent(indexName) + '/query', {
    headers: {
      'X-Algolia-Application-Id': ALGOLIA_APP_ID,
      'X-Algolia-API-Key': ALGOLIA_API_KEY,
      'Content-Type': 'application/json'
    },
    data: body
  });
}

function getFirestoreObjectId(hit) {
  if (hit.objectID) return String(hit.objectID);
  const p = hit.path || hit.doc_ref;
  return typeof p === 'string' ? p.split('/').pop() : null;
}

async function searchAnime(q, limit = 30) {
  return cachedNonEmpty('search|' + q + '|' + limit, 2 * 60000, async () => {
    const results = [];
    const seen = new Set();
    for (const indexName of [INDEX_SERIES, INDEX_RECENT]) {
      const data = await algoliaQuery(indexName, { query: q, hitsPerPage: limit });
      const hits = data && !data._error ? (data.hits || []) : [];
      for (const hit of hits) {
        const id = getFirestoreObjectId(hit);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        results.push(Object.assign({}, hit, { _firestore_id: id, _index: indexName }));
      }
    }
    return results;
  });
}

async function getLatestAnime(page = 0, limit = 50) {
  return cached('latest|' + page + '|' + limit, 2 * 60000, async () => {
    const data = await algoliaQuery(INDEX_RECENT, { query: '', hitsPerPage: limit, page });
    if (!data || data._error) {
      console.error('Latest anime error:', data && data.message);
      throw Object.assign(new Error('Failed to fetch latest anime'), { status: 502 });
    }
    return {
      total: data.nbHits,
      page: data.page,
      totalPages: data.nbPages,
      results: (data.hits || []).map(a => ({ id: getFirestoreObjectId(a), name: a.name || a.title || a.objectID, data: a }))
    };
  });
}

// فحص: بيرجّع حالة كل طلب للـ Algolia و Firestore عشان نعرف المشكلة فين
async function diag(q) {
  const out = { node: process.version, query: q, proxy: process.env.HTTPS_PROXY || process.env.https_proxy ? 'env' : 'none' };
  for (const ix of [INDEX_SERIES, INDEX_RECENT]) {
    const t = Date.now();
    const d = await algoliaQuery(ix, { query: q, hitsPerPage: 5 });
    out['algolia_' + ix] = d && d._error
      ? { ok: false, status: d.status, error: typeof d.message === 'string' ? d.message.slice(0, 300) : d.message, ms: Date.now() - t }
      : { ok: true, nbHits: d && d.nbHits, sample: ((d && d.hits) || []).slice(0, 3).map(h => ({ objectID: h.objectID, name: h.name || h.title || h.name_en })), ms: Date.now() - t };
  }
  const first = out.algolia_series && out.algolia_series.sample && out.algolia_series.sample[0];
  if (first && first.objectID) {
    const t = Date.now();
    const d = await requestJSON('GET', FIRESTORE_BASE + '/anime_list/' + encodeURIComponent(first.objectID));
    out.firestore = d && d._error ? { ok: false, status: d.status, ms: Date.now() - t } : { ok: true, fields: Object.keys((d && d.fields) || {}).length, ms: Date.now() - t };
  }
  return out;
}

// ===== Firestore =====
async function getAnimeDocument(id) {
  return cached('anime|' + id, 10 * 60000, async () => {
    const data = await requestJSON('GET', FIRESTORE_BASE + '/anime_list/' + encodeURIComponent(id));
    failUnlessMissing(data);
    if (!data || data._error) return null;
    return firestoreDocumentToDict(data.fields || {});
  });
}

async function getEpisodes(id) {
  return cached('eps|' + id, 5 * 60000, async () => {
    const data = await requestJSON('GET', FIRESTORE_BASE + '/anime_list/' + encodeURIComponent(id) + '/episodes_summery/summery');
    failUnlessMissing(data);
    if (!data || data._error) return [];
    const values = (data.fields && data.fields.episodes && data.fields.episodes.arrayValue && data.fields.episodes.arrayValue.values) || [];
    return values.map(item => firestoreDocumentToDict((item.mapValue && item.mapValue.fields) || {}));
  });
}

async function getServers(id, ep) {
  return cached('servers|' + id + '|' + ep, 5 * 60000, async () => {
    const base = FIRESTORE_BASE + '/anime_list/' + encodeURIComponent(id) + '/episodes/' + encodeURIComponent(ep) + '/servers';
    const docs = [];
    let pageToken = '';
    let guard = 0;
    do {
      const url = base + '?pageSize=100' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
      const data = await requestJSON('GET', url);
      failUnlessMissing(data);
      if (!data || data._error) break;
      docs.push(...(data.documents || (data.fields ? [data] : [])));
      pageToken = data.nextPageToken || '';
    } while (pageToken && ++guard < 20);
    return docs
      .map(d => firestoreDocumentToDict(d.fields || {}))
      .filter(s => s.link && s.visible !== false);
  });
}

function findEpisode(episodes, epId) {
  return episodes.find(e => String(e.doc_id) === String(epId));
}

// ===== Pixeldrain وكل السيرفرات =====
function isPixeldrain(url) {
  try { return /(^|\.)pixeldrain\.(com|net|dev)$/.test(new URL(url).hostname.toLowerCase()); }
  catch { return false; }
}

function extractPixeldrain(url) {
  const m = new URL(url).pathname.match(/\/(?:u|api\/file)\/([A-Za-z0-9_-]+)/);
  if (!m) throw new Error('Invalid Pixeldrain URL');
  const direct = 'https://pixeldrain.com/api/file/' + m[1];
  return { direct, api: '/api/download?link=' + encodeURIComponent(direct) };
}

// "1080p" → 1080، "FHD" → 1080، "HD" → 720، "SD" → 480
function qualityNumber(q) {
  const s = String(q == null ? '' : q).toUpperCase();
  const m = s.match(/\d{3,4}/);
  if (m) return Number(m[0]);
  if (/FHD|FULL\s*HD/.test(s)) return 1080;
  if (/HD/.test(s)) return 720;
  if (/SD/.test(s)) return 480;
  return 0;
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); }
  catch { return ''; }
}

function getPixeldrainServers(servers) {
  const seen = new Set();
  const out = [];
  for (const s of servers) {
    const link = String(s.link || '').trim();
    if (!link || !isPixeldrain(link) || seen.has(link)) continue;
    seen.add(link);
    const r = { server: 'PD', quality: s.quality || 'غير محدد', link, original: link, direct: null, api: null, status: 'FAILED' };
    try { Object.assign(r, extractPixeldrain(link)); r.status = 'SUCCESS'; }
    catch (e) { r.error = e.message; }
    out.push(r);
  }
  return out;
}

// كل السيرفرات، الأعلى جودة الأول، وجوه نفس الجودة Pixeldrain الأول
function getAllServerLinks(servers) {
  const seen = new Set();
  const out = [];
  for (const s of servers) {
    const link = String(s.link || '').trim();
    if (!link || seen.has(link)) continue;
    const host = hostOf(link);
    if (!host) continue;
    seen.add(link);
    const qn = qualityNumber(s.quality);
    const r = {
      server: s.name || s.server || s.title || host,
      host,
      quality: qn ? qn + 'p' : String(s.quality || 'غير محدد'),
      quality_num: qn,
      original: link,
      direct: link,
      pixeldrain: false
    };
    if (isPixeldrain(link)) {
      try { r.direct = extractPixeldrain(link).direct; r.pixeldrain = true; } catch {}
    }
    out.push(r);
  }
  out.sort((a, b) => (b.quality_num - a.quality_num) || (Number(b.pixeldrain) - Number(a.pixeldrain)));
  return out;
}

module.exports = {
  diag, searchAnime, getLatestAnime, getAnimeDocument, getEpisodes, getServers, findEpisode,
  isPixeldrain, extractPixeldrain, qualityNumber, getPixeldrainServers, getAllServerLinks
};
