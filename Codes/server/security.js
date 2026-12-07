// الأمان: إخفاء بيانات السيرفر ومفتاح الـ API المشفر
const crypto = require('crypto');
const { ADMIN_SECRET, UPSTREAM } = require('./config');

const UPO = new URL(UPSTREAM);
const SCRUB = [
  UPO.origin, UPO.origin.replace(/\//g, '\\/'),
  'https://' + UPO.host, ('https://' + UPO.host).replace(/\//g, '\\/'),
  UPO.host
];
function scrub(t) {
  for (const v of SCRUB) if (v && t.includes(v)) t = t.split(v).join('');
  return t;
}

if (!ADMIN_SECRET) console.warn('تنبيه: ADMIN_SECRET غير مضبوط — دخول الأدمن بالسر معطّل، ومفتاح الـ API عشوائي لكل تشغيل.');
const API_SECRET = crypto.createHash('sha256').update('as-api|' + (ADMIN_SECRET || crypto.randomBytes(32).toString('hex'))).digest();
function apiKey(sid) { return crypto.createHmac('sha256', API_SECRET).update(sid).digest(); }
function skScript() {
  const sid = crypto.randomBytes(12).toString('base64url');
  return '<script>window.__S=' + JSON.stringify([sid, apiKey(sid).toString('base64url')]) + ';</script>';
}

module.exports = { apiKey, scrub, skScript };
