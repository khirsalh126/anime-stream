// قاعدة بيانات الحسابات والجلسات (SQLite)
//  - لو TURSO_DATABASE_URL موجود: قاعدة SQLite على الإنترنت (Turso) والبيانات بتفضل بعد نوم السيرفر وإعادة النشر
//  - لو مش موجود: ملف SQLite محلي (data/app.db أو /data/app.db أو DATA_DIR)
//  - لو مكتبة @libsql/client مش متسطبة: بيرجع لملف JSON القديم (accounts.json)
// باقي السيرفر بيستخدم الكائن DB في الذاكرة (DB.users / DB.sessions) و saveDB() زي ما كان.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./config');

const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(ROOT, 'data'));
const JSON_FILE = path.join(DATA_DIR, 'accounts.json');
const REMOTE_URL = process.env.TURSO_DATABASE_URL || '';
const SESSION_TTL = 30 * 24 * 3600 * 1000;
const DB = { users: {}, sessions: {} };

try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}

let client = null;
let DB_FILE = JSON_FILE;
let PERSISTENT = DATA_DIR.startsWith('/data');
try {
  const { createClient } = require('@libsql/client');
  if (REMOTE_URL) {
    client = createClient({ url: REMOTE_URL, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
    DB_FILE = 'turso:' + REMOTE_URL.replace(/^[a-z+]+:\/\//i, '').split('?')[0];
    PERSISTENT = true;
  } else {
    DB_FILE = path.join(DATA_DIR, 'app.db');
    client = createClient({ url: 'file:' + DB_FILE });
  }
} catch (e) {
  client = null;
  console.error('SQLite client unavailable, using JSON file instead:', e.message);
}
if (process.env.RENDER && !PERSISTENT) {
  console.warn('تحذير: السيرفر على Render من غير قاعدة بيانات خارجية أو Disk، الحسابات هتضيع عند كل نوم/إعادة تشغيل. اضبط TURSO_DATABASE_URL و TURSO_AUTH_TOKEN.');
}

// ما اتحفظ فعلاً في القاعدة (عشان نكتب اللي اتغيّر بس)
const savedUsers = new Map();
const savedSessions = new Map();

function loadJsonFile() {
  try {
    const raw = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
    Object.assign(DB.users, raw.users || {});
    Object.assign(DB.sessions, raw.sessions || {});
    return true;
  } catch { return false; }
}

async function loadFromSql() {
  await client.execute('CREATE TABLE IF NOT EXISTS users (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  await client.execute('CREATE TABLE IF NOT EXISTS sessions (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER NOT NULL)');
  const u = await client.execute('SELECT k, v FROM users');
  const s = await client.execute('SELECT k, v FROM sessions');
  for (const r of u.rows) {
    try { DB.users[r.k] = JSON.parse(r.v); savedUsers.set(r.k, String(r.v)); } catch {}
  }
  for (const r of s.rows) {
    try { DB.sessions[r.k] = JSON.parse(r.v); savedSessions.set(r.k, String(r.v)); } catch {}
  }
  // أول تشغيل بعد التحويل: ننقل الحسابات القديمة من accounts.json للقاعدة
  if (!u.rows.length && loadJsonFile()) {
    console.log('تم نقل الحسابات القديمة من accounts.json إلى قاعدة البيانات');
    saveDB();
  }
}

const dbReady = (async () => {
  if (!client) { loadJsonFile(); return; }
  for (let i = 1; i <= 3; i++) {
    try { await loadFromSql(); return; }
    catch (e) {
      console.error('تحميل قاعدة البيانات فشل (محاولة ' + i + '):', e.message);
      if (i < 3) await new Promise(r => setTimeout(r, 1500));
    }
  }
  console.error('قاعدة البيانات مش متاحة، السيرفر هيشتغل بحسابات فاضية لحد إعادة التشغيل');
})().then(() => console.log('accounts db:', DB_FILE, '(' + Object.keys(DB.users).length + ' users)'));

let saveTimer = null, flushing = false, again = false;
function saveDB() {
  if (saveTimer) return;
  saveTimer = setTimeout(flush, 500);
}

async function flush() {
  saveTimer = null;
  if (!client) {
    try {
      const tmp = JSON_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(DB));
      fs.renameSync(tmp, JSON_FILE);
    } catch (e) { console.error('save accounts failed:', e.message); }
    return;
  }
  if (flushing) { again = true; return; }
  flushing = true;
  try {
    const stmts = [], doneU = [], doneS = [], delU = [], delS = [];
    for (const [k, u] of Object.entries(DB.users)) {
      const v = JSON.stringify(u);
      if (savedUsers.get(k) !== v) {
        stmts.push({ sql: 'INSERT INTO users (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', args: [k, v] });
        doneU.push([k, v]);
      }
    }
    for (const k of savedUsers.keys()) {
      if (!DB.users[k]) { stmts.push({ sql: 'DELETE FROM users WHERE k = ?', args: [k] }); delU.push(k); }
    }
    for (const [k, s] of Object.entries(DB.sessions)) {
      const v = JSON.stringify(s);
      if (savedSessions.get(k) !== v) {
        stmts.push({ sql: 'INSERT INTO sessions (k, v, exp) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, exp = excluded.exp', args: [k, v, Number(s.exp) || 0] });
        doneS.push([k, v]);
      }
    }
    for (const k of savedSessions.keys()) {
      if (!DB.sessions[k]) { stmts.push({ sql: 'DELETE FROM sessions WHERE k = ?', args: [k] }); delS.push(k); }
    }
    if (stmts.length) {
      await client.batch(stmts, 'write');
      doneU.forEach(([k, v]) => savedUsers.set(k, v));
      doneS.forEach(([k, v]) => savedSessions.set(k, v));
      delU.forEach(k => savedUsers.delete(k));
      delS.forEach(k => savedSessions.delete(k));
    }
  } catch (e) {
    console.error('save accounts failed:', e.message);
    again = true; // نعيد المحاولة بعد شوية
    setTimeout(() => { if (again) { again = false; saveDB(); } }, 5000);
    flushing = false;
    return;
  }
  flushing = false;
  if (again) { again = false; saveDB(); }
}

const hashPw = (pw, salt) => new Promise((resolve, reject) => {
  crypto.scrypt(pw, salt, 32, (err, key) => err ? reject(err) : resolve(key.toString('hex')));
});

function newSession(key) {
  const now = Date.now();
  for (const [t, s] of Object.entries(DB.sessions)) {
    if (s.exp < now) delete DB.sessions[t];
  }
  const token = crypto.randomBytes(24).toString('hex');
  DB.sessions[token] = { u: key, exp: now + SESSION_TTL };
  saveDB();
  return token;
}

function userFromToken(token) {
  if (typeof token !== 'string' || token.length > 100) return null;
  const s = DB.sessions[token];
  if (!s) return null;
  if (s.exp < Date.now()) { delete DB.sessions[token]; return null; }
  const u = DB.users[s.u];
  if (!u) return null;
  if (!u.last || Date.now() - u.last > 60000) { u.last = Date.now(); saveDB(); }
  return { key: s.u, name: u.name, admin: !!u.admin };
}

module.exports = { DB, DB_FILE, PERSISTENT, dbReady, hashPw, newSession, saveDB, userFromToken };
