// مسارات تسجيل الدخول والحسابات (/auth/)
const crypto = require('crypto');
const { readBody, sendJson } = require('./http-utils');
const { adminStats, checkAdminSecret, secretError } = require('./admin');
const { DB, hashPw, newSession, saveDB, userFromToken } = require('./db');
const { STATS } = require('./state');

const attempts = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, a] of attempts) if (now - a.t > 600000) attempts.delete(ip);
}, 600000).unref();
function tooMany(ip) {
  const now = Date.now();
  let a = attempts.get(ip);
  if (!a || now - a.t > 600000) { a = { t: now, n: 0 }; attempts.set(ip, a); }
  return ++a.n > 20;
}

const NAME_RE = /^[\p{L}\p{N}_.\-]{3,20}$/u;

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

async function authRoute(req, res, p) {
  try {
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

    if (req.method === 'POST' && (p === '/auth/register' || p === '/auth/login')) {
      if (tooMany(ip)) return sendJson(res, 429, { error: 'محاولات كثيرة، حاول بعد قليل.' });

      let b;
      try { b = JSON.parse((await readBody(req, 4096)) || '{}'); }
      catch { return sendJson(res, 400, { error: 'طلب غير صالح.' }); }

      const name = String(b.username || '').trim();
      const pw = String(b.password || '');
      if (!NAME_RE.test(name)) {
        return sendJson(res, 400, { error: 'اسم المستخدم من 3 إلى 20 حرف (حروف وأرقام و _ . - فقط).' });
      }
      if (pw.length < 6 || pw.length > 64) {
        return sendJson(res, 400, { error: 'كلمة المرور من 6 إلى 64 حرف.' });
      }
      const key = name.toLowerCase();
      const wantAdmin = b.admin === true;

      if (p === '/auth/register') {
        if (wantAdmin) {
          const bad = checkAdminSecret(b.adminSecret);
          if (bad) { const e = secretError(bad); return sendJson(res, e.status, { error: e.error }); }
        }
        if (Object.keys(DB.users).length >= 10000) return sendJson(res, 503, { error: 'التسجيل مغلق حاليًا.' });
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = await hashPw(pw, salt);
        if (DB.users[key]) return sendJson(res, 409, { error: 'اسم المستخدم مستخدم بالفعل.' });
        DB.users[key] = { name, salt, hash, created: Date.now(), last: Date.now(), logins: 1, admin: wantAdmin, data: {} };
        STATS.registers++;
        saveDB();
        return sendJson(res, 200, { token: newSession(key), name, admin: wantAdmin });
      }

      const u = DB.users[key];
      const h = await hashPw(pw, u ? u.salt : '0'.repeat(32));
      const ok = u && crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(u.hash, 'hex'));
      if (!ok) return sendJson(res, 401, { error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
      if (wantAdmin && !u.admin) {
        const bad = checkAdminSecret(b.adminSecret);
        if (bad) { const e = secretError(bad); return sendJson(res, e.status, { error: e.error }); }
        u.admin = true;
      }
      u.logins = (u.logins || 0) + 1;
      u.last = Date.now();
      STATS.logins++;
      saveDB();
      return sendJson(res, 200, { token: newSession(key), name: u.name, admin: !!u.admin });
    }

    if (req.method === 'POST' && p === '/auth/logout') {
      if (DB.sessions[bearer]) { delete DB.sessions[bearer]; saveDB(); }
      return sendJson(res, 200, { ok: true });
    }

    const who = userFromToken(bearer);
    if (!who) return sendJson(res, 401, { error: 'غير مسجّل.' });

    if (req.method === 'GET' && p === '/auth/me') return sendJson(res, 200, { name: who.name, admin: who.admin });

    if (req.method === 'GET' && p === '/auth/admin/stats') {
      if (!who.admin) return sendJson(res, 403, { error: 'للأدمن فقط.' });
      return sendJson(res, 200, adminStats());
    }

    if (req.method === 'GET' && p === '/auth/data') {
      return sendJson(res, 200, DB.users[who.key].data || {});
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

      DB.users[who.key].data = { fav: list(b.fav, 500), hist: list(b.hist, 30), seen, recent };
      saveDB();
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'not found' });
  } catch (e) {
    console.error('auth error:', e.message);
    try { sendJson(res, 500, { error: 'خطأ في السيرفر.' }); } catch {}
  }
}

module.exports = { authRoute };
