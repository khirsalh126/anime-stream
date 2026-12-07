// لوحة الإدارة والإحصائيات
const crypto = require('crypto');
const fs = require('fs');
const { ADMIN_SECRET, UPSTREAM, LOCAL_API } = require('./config');
const { STATS, allClients, rooms } = require('./state');
const { DB, DB_FILE } = require('./db');
const { currentTime } = require('./room-utils');

const secretFails = [];

function checkAdminSecret(s) {
  const now = Date.now();
  while (secretFails.length && now - secretFails[0] > 900000) secretFails.shift();
  if (!ADMIN_SECRET) return 'wrong'; // السر غير مضبوط: ممنوع الأدمن بالسر
  if (secretFails.length >= 10) return 'locked';
  const h = x => crypto.createHash('sha256').update(String(x || '')).digest();
  if (crypto.timingSafeEqual(h(s), h(ADMIN_SECRET))) return null;
  secretFails.push(now);
  return 'wrong';
}
function secretError(code) {
  return code === 'locked'
    ? { status: 429, error: 'محاولات كثيرة لكلمة السر، حاول بعد قليل.' }
    : { status: 403, error: 'كلمة سر المكوّرين غير صحيحة.' };
}

function adminStats() {
  const now = Date.now();
  const onlineAcc = new Map();
  for (const c of allClients) if (c.user) onlineAcc.set(c.user.key, c.room ? c.room.id : null);

  const accounts = Object.entries(DB.users).map(([k, u]) => {
    const d = u.data || {};
    return {
      name: u.name,
      admin: !!u.admin,
      created: u.created || 0,
      last: u.last || null,
      logins: u.logins || 0,
      fav: (d.fav || []).length,
      hist: (d.hist || []).length,
      seen: Object.keys(d.seen || {}).length,
      online: onlineAcc.has(k),
      room: onlineAcc.get(k) || null
    };
  }).sort((a, b) => b.created - a.created);

  const favCount = new Map();
  for (const u of Object.values(DB.users)) {
    for (const f of ((u.data && u.data.fav) || [])) {
      const t = f.title || f.id;
      favCount.set(t, (favCount.get(t) || 0) + 1);
    }
  }
  const top = [...favCount].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([title, n]) => ({ title, n }));

  let chatStored = 0;
  const roomList = [...rooms.values()].map(r => {
    chatStored += r.chat.length;
    return {
      id: r.id,
      title: r.title || '',
      playing: !!r.state.playing,
      time: Math.round(currentTime(r)),
      chat: r.chat.length,
      empty: r.clients.size === 0,
      users: [...r.clients.values()].map(c => ({ name: c.name, admin: c.id === r.adminId, mic: !!c.mic, account: !!c.user }))
    };
  });

  const people = [...allClients].filter(c => c.room).map(c => ({
    name: c.name, account: !!c.user, admin: c.room.adminId === c.id, room: c.room.id, mic: !!c.mic
  }));

  let dataSize = 0;
  try { dataSize = fs.statSync(DB_FILE).size; } catch {}
  const mem = process.memoryUsage();

  return {
    now,
    online: {
      connections: allClients.size,
      inRooms: people.length,
      accounts: onlineAcc.size,
      guests: people.filter(p => !p.account).length
    },
    users: {
      total: accounts.length,
      admins: accounts.filter(a => a.admin).length,
      today: accounts.filter(a => now - a.created < 86400000).length,
      list: accounts
    },
    rooms: { total: roomList.length, active: roomList.filter(r => !r.empty).length, list: roomList },
    people,
    top,
    totals: {
      requests: STATS.requests, api: STATS.api, wsTotal: STATS.wsTotal, peak: STATS.peak,
      roomsCreated: STATS.roomsCreated, messages: STATS.messages,
      logins: STATS.logins, registers: STATS.registers, chatStored
    },
    server: {
      uptime: Math.round((now - STATS.start) / 1000),
      rss: Math.round(mem.rss / 1048576),
      heap: Math.round(mem.heapUsed / 1048576),
      node: process.version,
      upstream: LOCAL_API ? 'built-in' : UPSTREAM,
      dataFile: DB_FILE,
      dataSize,
      persistent: DB_FILE.startsWith('/data'),
      sessions: [...require('./sessions').sessions.values()].filter(s => s.exp > now).length
    }
  };
}

module.exports = { adminStats, checkAdminSecret, secretError };
