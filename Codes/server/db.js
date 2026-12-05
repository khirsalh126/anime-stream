// قاعدة بيانات الحسابات والجلسات
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./config');

const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(ROOT, 'data'));
const DB_FILE = path.join(DATA_DIR, 'accounts.json');
const SESSION_TTL = 30 * 24 * 3600 * 1000;
let DB = { users: {}, sessions: {} };
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  DB.users = raw.users || {};
  DB.sessions = raw.sessions || {};
} catch {}
console.log('accounts file:', DB_FILE, '(' + Object.keys(DB.users).length + ' users)');

let saveTimer = null;
function saveDB() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const tmp = DB_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(DB));
      fs.renameSync(tmp, DB_FILE);
    } catch (e) {
      console.error('save accounts failed:', e.message);
    }
  }, 500);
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

module.exports = { DB, DB_FILE, hashPw, newSession, saveDB, userFromToken };
