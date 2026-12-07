// جلسات تسجيل الدخول (Firebase) في الذاكرة — مشتركة بين auth.js و websocket.js
const sessions = new Map();

// نفس شكل الدالة القديمة: { key, name, admin } أو null
function userFromToken(token) {
  if (!token || typeof token !== 'string' || token.length > 200) return null;
  const s = sessions.get(token);
  if (!s) return null;
  if (s.exp < Date.now()) { sessions.delete(token); return null; }
  return { key: s.uid, name: s.displayName, admin: !!s.admin };
}

module.exports = { sessions, userFromToken };
