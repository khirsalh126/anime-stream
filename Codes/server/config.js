// الإعدادات العامة
const path = require('path');

// المجلد الرئيسي للمشروع (اللي فيه index.html و server.js)
const ROOT = path.join(__dirname, '..', '..');

const PORT = Number(process.env.PORT) || 3000;
// الـ API بقى جوه المشروع (Codes/server/source.js و local-api.js)
// لو عايز ترجع للـ API الخارجي القديم، حط متغير البيئة UPSTREAM بعنوانه
const LOCAL_API = !process.env.UPSTREAM;
const UPSTREAM = (process.env.UPSTREAM || 'https://khir123-khir.hf.space').replace(/\/+$/, '');
const MAX_PAYLOAD = 1024 * 1024;
const ROOM_TTL = Number(process.env.ROOM_TTL_MIN || 360) * 60000;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const AL = 'ar-EG,ar;q=0.9,en-US;q=0.8';

// يُفضّل ضبط ADMIN_SECRET و FIREBASE_API_KEY في متغيرات البيئة (Environment / Secrets)
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'poiuypoiuy';
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'animewitcher-1c66d';
// مفتاح Firebase Web مش سري (بيتحط في تطبيقات الويب)؛ وتقدر تغيّره من متغير البيئة. قيّده من Google Cloud Console.
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAcbWRwfFNnCpoydDXlEALWnM_TYVcJOMU';

module.exports = {
  ROOT,
  LOCAL_API,
  ADMIN_SECRET,
  FIREBASE_PROJECT_ID,
  FIREBASE_API_KEY,
  AL,
  MAX_PAYLOAD,
  PORT,
  ROOM_TTL,
  UA,
  UPSTREAM
};
