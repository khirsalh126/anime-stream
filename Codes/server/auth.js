// مسارات تسجيل الدخول والحسابات والمفضلة وتغيير كلمة المرور عبر Firebase Auth + Firestore
const crypto = require('crypto');
const https = require('https');
const { readBody, sendJson } = require('./http-utils');
const { adminStats, checkAdminSecret, secretError } = require('./admin');
const { FIREBASE_PROJECT_ID, FIREBASE_API_KEY } = require('./config');
const { STATS, rooms, allClients } = require('./state');

const AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents`;

// الجلسات مشتركة مع websocket.js عبر sessions.js
const { sessions } = require('./sessions');
const SESSION_TTL = 30 * 24 * 3600 * 1000;

const attempts = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, a] of attempts) if (now - a.t > 600000) attempts.delete(ip);
  for (const [tok, s] of sessions) if (s.exp < now) sessions.delete(tok);
}, 600000).unref();

function tooMany(ip) {
  const now = Date.now();
  let a = attempts.get(ip);
  if (!a || now - a.t > 600000) { a = { t: now, n: 0 }; attempts.set(ip, a); }
  return ++a.n > 20;
}

function httpsJson(method, urlStr, bodyObj, headers = {}) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(urlStr); } catch (e) { return reject(e); }
    const payload = bodyObj != null ? Buffer.from(JSON.stringify(bodyObj), 'utf8') : null;
    const reqHeaders = Object.assign({
      Accept: 'application/json'
    }, headers);
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json; charset=utf-8';
      reqHeaders['Content-Length'] = payload.length;
    }
    const req = https.request({
      method,
      hostname: u.hostname,
      port: Number(u.port) || 443,
      path: u.pathname + u.search,
      headers: reqHeaders
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let parsed = {};
        try { parsed = raw ? JSON.parse(raw) : {}; } catch { parsed = { raw }; }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          const msg = parsed?.error?.message || `HTTP ${res.statusCode}`;
          const err = new Error(msg);
          err.status = res.statusCode;
          err.firebaseMessage = msg;
          return reject(err);
        }
        resolve(parsed);
      });
    });
    req.on('error', reject);
    req.setTimeout(25000, () => req.destroy(new Error('Firebase request timeout')));
    if (payload) req.write(payload);
    req.end();
  });
}

function requireApiKey(res) {
  if (!FIREBASE_API_KEY) {
    sendJson(res, 500, { error: 'لم يتم ضبط FIREBASE_API_KEY في متغيرات البيئة.' });
    return false;
  }
  return true;
}

function mapFirebaseError(msg) {
  const code = String(msg || '');
  if (code.includes('EMAIL_EXISTS')) return { status: 409, error: 'البريد الإلكتروني مستخدم بالفعل.' };
  if (code.includes('EMAIL_NOT_FOUND') || code.includes('INVALID_PASSWORD') || code.includes('INVALID_LOGIN_CREDENTIALS')) {
    return { status: 401, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
  }
  if (code.includes('WEAK_PASSWORD')) return { status: 400, error: 'كلمة المرور ضعيفة (6 أحرف على الأقل).' };
  if (code.includes('INVALID_EMAIL')) return { status: 400, error: 'صيغة البريد الإلكتروني غير صحيحة.' };
  if (code.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) return { status: 429, error: 'محاولات كثيرة، حاول لاحقًا.' };
  if (code.includes('CREDENTIAL_TOO_OLD_LOGIN_AGAIN')) return { status: 401, error: 'يجب تسجيل الدخول مرة أخرى لتغيير كلمة المرور.' };
  if (code.includes('TOKEN_EXPIRED') || code.includes('INVALID_ID_TOKEN')) return { status: 401, error: 'انتهت الجلسة، سجل الدخول مجددًا.' };
  return { status: 400, error: code || 'تعذر إتمام العملية.' };
}

function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(toFirestoreValue) } };
  }
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (val !== undefined) fields[k] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function fromFirestoreValue(v) {
  if (!v || typeof v !== 'object') return v;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = fromFirestoreValue(val);
    return out;
  }
  return null;
}

function docToObject(doc) {
  const fields = doc?.fields || {};
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = fromFirestoreValue(v);
  return out;
}

function cleanCard(o) {
  return {
    id: String(o.id).slice(0, 200),
    title: String(o.title ?? '').slice(0, 300),
    poster: String(o.poster ?? '').slice(0, 500),
    malScore: typeof o.malScore === 'number' ? o.malScore : null,
    kind: o.kind ? String(o.kind).slice(0, 50) : undefined,
    ep: o.ep != null ? String(o.ep).slice(0, 20) : undefined,
    pct: typeof o.pct === 'number' ? o.pct : undefined
  };
}

function createSession({ idToken, refreshToken, uid, email, displayName, admin }) {
  const token = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  sessions.set(token, {
    uid,
    email: email || '',
    displayName: displayName || (email ? email.split('@')[0] : uid),
    admin: !!admin,
    idToken,
    refreshToken: refreshToken || '',
    idTokenExp: now + 3500 * 1000,
    exp: now + SESSION_TTL
  });
  return token;
}

async function getValidSession(bearerToken) {
  if (!bearerToken || typeof bearerToken !== 'string' || bearerToken.length > 200) return null;
  const s = sessions.get(bearerToken);
  if (!s || s.exp < Date.now()) {
    sessions.delete(bearerToken);
    return null;
  }
  if (Date.now() >= s.idTokenExp && s.refreshToken && FIREBASE_API_KEY) {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: s.refreshToken
    }).toString();
    const refRes = await new Promise((resolve, reject) => {
      const payload = Buffer.from(params, 'utf8');
      const req = https.request({
        method: 'POST',
        hostname: 'securetoken.googleapis.com',
        port: 443,
        path: `/v1/token?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': payload.length
        }
      }, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const txt = Buffer.concat(chunks).toString('utf8');
          let j = {};
          try { j = txt ? JSON.parse(txt) : {}; } catch {}
          if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(j?.error?.message || 'REFRESH_FAILED'));
          resolve(j);
        });
      });
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
    s.idToken = refRes.id_token || s.idToken;
    s.refreshToken = refRes.refresh_token || s.refreshToken;
    s.uid = refRes.user_id || s.uid;
    s.idTokenExp = Date.now() + (Number(refRes.expires_in || 3600) - 60) * 1000;
  }
  return s;
}

async function getUserDoc(uid, idToken) {
  const url = `${FIRESTORE_BASE}/users/${encodeURIComponent(uid)}`;
  try {
    const doc = await httpsJson('GET', url, null, { Authorization: `Bearer ${idToken}` });
    const obj = docToObject(doc);
    if (obj.uid && obj.uid !== uid) {
      const err = new Error('Forbidden: document ownership mismatch');
      err.status = 403;
      throw err;
    }
    return obj;
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

async function upsertUserDoc(uid, idToken, dataObj) {
  const url = `${FIRESTORE_BASE}/users/${encodeURIComponent(uid)}`;
  const existing = await getUserDoc(uid, idToken);
  if (existing && existing.uid && existing.uid !== uid) {
    const err = new Error('Forbidden: cannot overwrite another user document');
    err.status = 403;
    throw err;
  }
  const merged = Object.assign({}, existing || {}, dataObj, { uid });
  const fields = {};
  for (const [k, v] of Object.entries(merged)) fields[k] = toFirestoreValue(v);
  await httpsJson('PATCH', url, { fields }, { Authorization: `Bearer ${idToken}` });
  return merged;
}

// البحث عن مستند المستخدم في AnimeWitcher بناءً على uid الفعلي فقط
async function findAnimeWitcherUserDocId(uid, idToken) {
  try {
    const rows = await httpsJson(
      'POST',
      `${FIRESTORE_BASE}:runQuery`,
      {
        structuredQuery: {
          from: [{ collectionId: 'users' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'uid' },
              op: 'EQUAL',
              value: { stringValue: String(uid) }
            }
          },
          limit: 1
        }
      },
      { Authorization: `Bearer ${idToken}` }
    );
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const doc = row?.document;
        if (!doc) continue;
        const obj = docToObject(doc);
        if (obj.uid !== uid) continue;
        const parts = String(doc.name || '').split('/');
        const idx = parts.indexOf('users');
        if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
      }
    }
  } catch {}
  return null;
}

// جلب مفضلة المستخدم من AnimeWitcher (users/{docId}/fav_anime) وتحويلها لصيغة كروت الموقع
async function fetchAnimeWitcherFavorites(uid, idToken) {
  const docId = await findAnimeWitcherUserDocId(uid, idToken);
  if (!docId) return [];

  const items = [];
  let pageToken = '';
  let guard = 0;
  do {
    const qs = new URLSearchParams({ pageSize: '300' });
    if (pageToken) qs.set('pageToken', pageToken);
    const url = `${FIRESTORE_BASE}/users/${encodeURIComponent(docId)}/fav_anime?${qs.toString()}`;
    let res;
    try {
      res = await httpsJson('GET', url, null, { Authorization: `Bearer ${idToken}` });
    } catch (e) {
      if (e.status === 403 || e.status === 404) break;
      throw e;
    }
    const docs = Array.isArray(res?.documents) ? res.documents : [];
    for (const d of docs) {
      const f = docToObject(d);
      const docNameParts = String(d.name || '').split('/');
      const fallbackId = docNameParts[docNameParts.length - 1] || '';
      const animeId = String(f.anime_doc_id || f.animeId || f.id || fallbackId || '').trim();
      const title = String(f.name || f.title || '').trim();
      if (!animeId && !title) continue;
      items.push(cleanCard({
        id: animeId || title,
        title: title || animeId,
        poster: String(f.image || f.poster || ''),
        malScore: typeof f.malScore === 'number' ? f.malScore : null,
        kind: f.type ? String(f.type) : undefined
      }));
    }
    pageToken = res?.nextPageToken || '';
  } while (pageToken && ++guard < 20);

  return items;
}

function mergeCards(primaryList, secondaryList, max = 500) {
  const seen = new Set();
  const out = [];
  for (const item of [...(primaryList || []), ...(secondaryList || [])]) {
    if (!item || item.id == null) continue;
    const key = String(item.id);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleanCard(item));
    if (out.length >= max) break;
  }
  return out;
}

async function authRoute(req, res, p) {
  try {
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();

    if (req.method === 'POST' && (p === '/auth/register' || p === '/auth/login')) {
      if (!requireApiKey(res)) return;
      if (tooMany(ip)) return sendJson(res, 429, { error: 'محاولات كثيرة، حاول بعد قليل.' });

      let b;
      try { b = JSON.parse((await readBody(req, 4096)) || '{}'); }
      catch { return sendJson(res, 400, { error: 'طلب غير صالح.' }); }

      const email = String(b.email || '').trim();
      const pw = String(b.password || '');
      const displayName = String(b.username || b.name || '').trim();
      const wantAdmin = b.admin === true;

      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { error: 'أدخل بريدًا إلكترونيًا صحيحًا.' });
      }
      if (pw.length < 6 || pw.length > 64) {
        return sendJson(res, 400, { error: 'كلمة المرور من 6 إلى 64 حرف.' });
      }

      if (p === '/auth/register') {
        if (wantAdmin) {
          const bad = checkAdminSecret(b.adminSecret);
          if (bad) { const e = secretError(bad); return sendJson(res, e.status, { error: e.error }); }
        }
        const authRes = await httpsJson('POST', `${AUTH_BASE}/accounts:signUp?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
          email,
          password: pw,
          returnSecureToken: true
        });
        const uid = authRes.localId;
        const cleanName = displayName || email.split('@')[0];

        if (displayName) {
          await httpsJson('POST', `${AUTH_BASE}/accounts:update?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
            idToken: authRes.idToken,
            displayName: cleanName,
            returnSecureToken: false
          });
        }

        await upsertUserDoc(uid, authRes.idToken, {
          name: cleanName,
          email: authRes.email || email,
          admin: wantAdmin,
          created: Date.now(),
          last: Date.now(),
          logins: 1,
          data: { fav: [], hist: [], seen: {}, recent: [] }
        });

        STATS.registers++;
        const token = createSession({
          idToken: authRes.idToken,
          refreshToken: authRes.refreshToken,
          uid,
          email: authRes.email || email,
          displayName: cleanName,
          admin: wantAdmin
        });
        return sendJson(res, 200, { token, name: cleanName, email: authRes.email || email, uid, admin: wantAdmin });
      }

      const signRes = await httpsJson('POST', `${AUTH_BASE}/accounts:signInWithPassword?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
        email,
        password: pw,
        returnSecureToken: true
      });
      const uid = signRes.localId;
      let userDoc = await getUserDoc(uid, signRes.idToken);
      let isAdmin = !!(userDoc && userDoc.admin);

      if (wantAdmin && !isAdmin) {
        const bad = checkAdminSecret(b.adminSecret);
        if (bad) { const e = secretError(bad); return sendJson(res, e.status, { error: e.error }); }
        isAdmin = true;
      }

      const resolvedName = signRes.displayName || (userDoc && userDoc.name) || displayName || email.split('@')[0];
      userDoc = await upsertUserDoc(uid, signRes.idToken, {
        name: resolvedName,
        email: signRes.email || email,
        admin: isAdmin,
        created: (userDoc && userDoc.created) || Date.now(),
        last: Date.now(),
        logins: ((userDoc && userDoc.logins) || 0) + 1,
        data: (userDoc && userDoc.data) || { fav: [], hist: [], seen: {}, recent: [] }
      });

      STATS.logins++;
      const token = createSession({
        idToken: signRes.idToken,
        refreshToken: signRes.refreshToken,
        uid,
        email: signRes.email || email,
        displayName: resolvedName,
        admin: isAdmin
      });
      return sendJson(res, 200, { token, name: resolvedName, email: signRes.email || email, uid, admin: isAdmin });
    }

    if (req.method === 'POST' && p === '/auth/reset-password') {
      if (!requireApiKey(res)) return;
      let b;
      try { b = JSON.parse((await readBody(req, 2048)) || '{}'); }
      catch { return sendJson(res, 400, { error: 'طلب غير صالح.' }); }
      const email = String(b.email || '').trim();
      if (!email || !email.includes('@')) return sendJson(res, 400, { error: 'أدخل بريدًا إلكترونيًا صحيحًا.' });

      await httpsJson('POST', `${AUTH_BASE}/accounts:sendOobCode?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
        requestType: 'PASSWORD_RESET',
        email
      });
      return sendJson(res, 200, { ok: true, message: 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.' });
    }

    if (req.method === 'POST' && p === '/auth/logout') {
      if (bearer) sessions.delete(bearer);
      return sendJson(res, 200, { ok: true });
    }

    const s = await getValidSession(bearer);
    if (!s) return sendJson(res, 401, { error: 'غير مسجّل.' });

    if (req.method === 'GET' && p === '/auth/me') {
      return sendJson(res, 200, { name: s.displayName, email: s.email, uid: s.uid, admin: s.admin });
    }

    if (req.method === 'POST' && p === '/auth/change-password') {
      if (!requireApiKey(res)) return;
      let b;
      try { b = JSON.parse((await readBody(req, 2048)) || '{}'); }
      catch { return sendJson(res, 400, { error: 'طلب غير صالح.' }); }
      const newPassword = String(b.newPassword || '');
      if (newPassword.length < 6 || newPassword.length > 64) {
        return sendJson(res, 400, { error: 'كلمة المرور الجديدة يجب أن تكون من 6 إلى 64 حرفًا.' });
      }
      const upd = await httpsJson('POST', `${AUTH_BASE}/accounts:update?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
        idToken: s.idToken,
        password: newPassword,
        returnSecureToken: true
      });
      if (upd.idToken) s.idToken = upd.idToken;
      if (upd.refreshToken) s.refreshToken = upd.refreshToken;
      s.idTokenExp = Date.now() + (Number(upd.expiresIn || 3600) - 60) * 1000;
      return sendJson(res, 200, { ok: true, message: 'تم تغيير كلمة المرور بنجاح.' });
    }

    if (req.method === 'GET' && p === '/auth/admin/stats') {
      if (!s.admin) return sendJson(res, 403, { error: 'للأدمن فقط.' });
      const baseStats = adminStats();
      baseStats.server.storage = 'Firestore (' + FIREBASE_PROJECT_ID + ')';
      baseStats.server.persistent = true;
      baseStats.online.connections = allClients.size;
      baseStats.rooms.total = rooms.size;
      return sendJson(res, 200, baseStats);
    }

    if (req.method === 'GET' && p === '/auth/data') {
      const doc = await getUserDoc(s.uid, s.idToken);
      const data = (doc && doc.data && typeof doc.data === 'object') ? doc.data : {};
      const siteFav = Array.isArray(data.fav) ? data.fav.map(cleanCard) : [];
      const witcherFav = await fetchAnimeWitcherFavorites(s.uid, s.idToken);
      const mergedFav = mergeCards(siteFav, witcherFav, 500);

      return sendJson(res, 200, {
        fav: mergedFav,
        hist: Array.isArray(data.hist) ? data.hist : [],
        seen: (data.seen && typeof data.seen === 'object') ? data.seen : {},
        recent: Array.isArray(data.recent) ? data.recent : []
      });
    }

    if (req.method === 'PUT' && p === '/auth/data') {
      let b;
      try { b = JSON.parse((await readBody(req, 512 * 1024)) || '{}'); }
      catch { return sendJson(res, 400, { error: 'طلب غير صالح.' }); }

      const list = (a, max) => (Array.isArray(a) ? a : []).slice(0, max)
        .filter(x => x && typeof x === 'object' && x.id != null).map(cleanCard);

      const seen = Object.create(null);
      if (b.seen && typeof b.seen === 'object' && !Array.isArray(b.seen)) {
        for (const k of Object.keys(b.seen).slice(0, 2000)) {
          if (k === '__proto__' || !Array.isArray(b.seen[k])) continue;
          seen[k.slice(0, 200)] = b.seen[k].slice(0, 5000).map(x => String(x).slice(0, 30));
        }
      }
      const recent = (Array.isArray(b.recent) ? b.recent : []).slice(0, 8).map(x => String(x).slice(0, 100));

      const payloadData = {
        fav: list(b.fav, 500),
        hist: list(b.hist, 30),
        seen,
        recent
      };

      await upsertUserDoc(s.uid, s.idToken, {
        name: s.displayName,
        email: s.email,
        admin: s.admin,
        last: Date.now(),
        data: payloadData
      });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'not found' });
  } catch (e) {
    if (e.status === 403) return sendJson(res, 403, { error: 'غير مسموح بالوصول إلى بيانات مستخدم آخر.' });
    if (e.firebaseMessage) {
      const mapped = mapFirebaseError(e.firebaseMessage);
      return sendJson(res, mapped.status, { error: mapped.error });
    }
    console.error('auth error:', e.message);
    try { sendJson(res, 500, { error: 'خطأ في السيرفر.' }); } catch {}
  }
}

module.exports = { authRoute };
