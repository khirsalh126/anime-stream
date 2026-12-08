// جلسات تسجيل الدخول (Firebase) — مشتركة بين auth.js و websocket.js
// بتتحفظ في قاعدة البيانات (SQLite / Turso) عشان ما تضيعش لما السيرفر ينام أو يتعاد تشغيله
const { DB, saveDB, dbReady } = require('./db');

class PersistentMap extends Map {
  set(k, v) { super.set(k, v); DB.sessions[k] = v; saveDB(); return this; }
  delete(k) {
    const r = super.delete(k);
    if (k in DB.sessions) { delete DB.sessions[k]; saveDB(); }
    return r;
  }
}
const sessions = new PersistentMap();

// تحميل الجلسات المحفوظة (وتنضيف المنتهي والقديم)
dbReady.then(() => {
  const now = Date.now();
  let cleaned = false;
  for (const [k, v] of Object.entries(DB.sessions)) {
    if (v && v.uid && v.exp > now) Map.prototype.set.call(sessions, k, v);
    else { delete DB.sessions[k]; cleaned = true; }
  }
  if (cleaned) saveDB();
  console.log('sessions restored:', sessions.size);
});

// نفس شكل الدالة القديمة: { key, name, admin } أو null
function userFromToken(token) {
  if (!token || typeof token !== 'string' || token.length > 200) return null;
  const s = sessions.get(token);
  if (!s) return null;
  if (s.exp < Date.now()) { sessions.delete(token); return null; }
  return { key: s.uid, name: s.displayName, admin: !!s.admin };
}

module.exports = { sessions, userFromToken };
