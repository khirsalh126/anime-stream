// WebSocket: الدخول والخروج ومعالجة الرسائل
const crypto = require('crypto');
const { broadcast, clean, currentTime, frame, historyFor, ownerOf, send, snapshot, systemMessage, usersList, validMeta } = require('./room-utils');
const { STATS, allClients, rooms } = require('./state');
const { MAX_PAYLOAD, ROOM_TTL } = require('./config');
const { userFromToken } = require('./sessions');
const { probeAny } = require('./links');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function enter(client, room, name) {
  if (room.deleteTimer) { clearTimeout(room.deleteTimer); room.deleteTimer = null; }
  const wasEmpty = room.clients.size === 0;
  client.name = name;
  client.room = room;
  client.mic = false;
  room.clients.set(client.id, client);

  if (wasEmpty) room.adminId = client.id;
  else if (client.token && room.adminToken && client.token === room.adminToken && room.adminId !== client.id) {
    room.adminId = client.id;
  }

  send(client, {
    t: 'joined',
    id: client.id,
    room: room.id,
    url: room.url,
    kind: room.kind,
    state: snapshot(room),
    users: usersList(room),
    title: room.title || '',
    history: historyFor(room, client),
    meta: room.meta || null,
    admin: client.id === room.adminId
  });
  broadcast(room, { t: 'users', users: usersList(room) });
  systemMessage(room, name + ' دخل الغرفة');
}

function leave(client) {
  const room = client.room;
  if (!room) return;
  client.room = null;
  room.clients.delete(client.id);

  if (room.clients.size === 0) {
    room.state = { playing: false, time: currentTime(room), at: Date.now() };
    room.deleteTimer = setTimeout(() => {
      if (room.clients.size === 0 && rooms.get(room.id) === room) rooms.delete(room.id);
    }, ROOM_TTL);
    return;
  }

  if (room.adminId === client.id) {
    room.adminId = room.clients.keys().next().value;
    systemMessage(room, room.clients.get(room.adminId).name + ' أصبح الأدمن');
  }
  broadcast(room, { t: 'users', users: usersList(room) });
  systemMessage(room, client.name + ' خرج من الغرفة');
}

async function handle(client, m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return;
  const now = Date.now();
  if (!client.rateWindow || now - client.rateWindow.start >= 10000) client.rateWindow = { start: now, count: 0 };
  if (++client.rateWindow.count > 90) {
    return send(client, { t: 'error', msg: 'طلبات كثيرة بسرعة. انتظر قليلًا.' });
  }
  if (typeof m.token === 'string') client.token = clean(m.token, 64);
  client.user = typeof m.auth === 'string' ? userFromToken(m.auth) : null;

  switch (m.t) {
    case 'create': {
      if (client.room) return;
      const id = clean(m.room, 40);
      const name = client.user ? client.user.name : clean(m.name, 30);
      const rawUrl = clean(m.url, 2000);
      const title = clean(m.title, 120);

      if (!id || !name || !rawUrl) return send(client, { t: 'error', msg: 'اكتب بيانات الغرفة والرابط.' });
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) return send(client, { t: 'error', msg: 'معرّف الغرفة غير صالح.' });
      if (/[\u0000-\u001f]/.test(name)) return send(client, { t: 'error', msg: 'الاسم غير صالح.' });
      if (rooms.has(id)) return send(client, { t: 'error', msg: 'معرّف الغرفة مستخدم بالفعل.' });

      send(client, { t: 'sys', text: 'جاري فحص رابط الفيديو...' });
      const result = await probeAny(rawUrl);
      if (!result.ok) return send(client, { t: 'error', msg: result.message });
      if (client.socket.destroyed || client.room || rooms.has(id)) return;

      const room = {
        id,
        url: result.url,
        kind: result.type,
        title,
        state: { playing: false, time: 0, at: Date.now() },
        adminId: client.id,
        adminToken: client.token || null,
        meta: validMeta(m.meta),
        chat: [],
        deleteTimer: null,
        clients: new Map()
      };
      rooms.set(id, room);
      STATS.roomsCreated++;
      enter(client, room, name);

      if (result.unverified) {
        send(client, { t: 'sys', text: 'تعذر فحص الرابط تلقائيًا، سيتم تجربته مباشرة في المتصفح.' });
      }
      break;
    }

    case 'join': {
      if (client.room) return;
      const id = clean(m.room, 40);
      const name = client.user ? client.user.name : clean(m.name, 30);
      if (!id || !name) return send(client, { t: 'error', msg: 'اكتب معرّف الغرفة واسمك.' });
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) return send(client, { t: 'error', msg: 'معرّف الغرفة غير صالح.' });
      if (/[\u0000-\u001f]/.test(name)) return send(client, { t: 'error', msg: 'الاسم غير صالح.' });

      const room = rooms.get(id);
      if (!room) return send(client, { t: 'error', msg: 'الغرفة غير موجودة أو انتهت.' });
      enter(client, room, name);
      break;
    }

    case 'control': {
      const room = client.room;
      if (!room || room.adminId !== client.id) return;
      const time = Number(m.time);
      if (!Number.isFinite(time) || time < 0 || time > 604800) return;

      let playing = room.state.playing;
      if (m.action === 'play') playing = true;
      else if (m.action === 'pause') playing = false;
      else if (m.action === 'seek') playing = room.state.playing;
      else if (m.action === 'sync') playing = !!m.playing;
      else return;

      room.state = { playing, time, at: Date.now() };
      broadcast(room, { t: 'state', action: m.action, ...snapshot(room) });
      break;
    }

    case 'setUrl': {
      const room = client.room;
      if (!room || room.adminId !== client.id) return;
      const rawUrl = clean(m.url, 2000);
      const title = clean(m.title, 120);

      send(client, { t: 'sys', text: 'جاري فحص الفيديو الجديد...' });
      const result = await probeAny(rawUrl);
      if (!result.ok) return send(client, { t: 'error', msg: result.message });
      if (client.room !== room || room.adminId !== client.id) return;

      room.url = result.url;
      room.kind = result.type;
      room.title = title;
      room.meta = validMeta(m.meta);
      room.state = { playing: false, time: 0, at: Date.now() };

      broadcast(room, {
        t: 'url',
        url: room.url,
        kind: room.kind,
        title: room.title || '',
        meta: room.meta || null,
        state: snapshot(room)
      });
      systemMessage(room, title ? ('الأدمن شغّل: ' + title) : 'الأدمن غيّر الفيديو');

      if (result.unverified) {
        send(client, { t: 'sys', text: 'تعذر فحص الرابط تلقائيًا، سيتم تجربته مباشرة في المتصفح.' });
      }
      break;
    }

    case 'chat': {
      const room = client.room;
      const text = clean(m.text, 500);
      if (!room || !text) return;

      room.chat.push({ from: client.name, owner: ownerOf(client), text, ts: Date.now() });
      if (room.chat.length > 300) room.chat.splice(0, room.chat.length - 300);
      STATS.messages++;
      broadcast(room, { t: 'chat', from: client.name, id: client.id, text, ts: Date.now() });
      break;
    }

    case 'mic': {
      const room = client.room;
      if (!room) return;
      client.mic = !!m.on;
      broadcast(room, { t: 'users', users: usersList(room) });
      break;
    }

    case 'signal': {
      const room = client.room;
      if (!room || !m.data || typeof m.data !== 'object') return;
      const target = room.clients.get(String(m.to));
      if (!target || target === client) return;
      send(target, { t: 'signal', from: client.id, data: m.data });
      break;
    }
  }
}

function wsAccept(key) {
  return crypto.createHash('sha1').update(key + GUID).digest('base64');
}

function attach(socket) {
  const client = {
    id: crypto.randomBytes(6).toString('hex'),
    socket, name: '', room: null, mic: false, token: '', rateWindow: null, alive: true
  };
  allClients.add(client);
  STATS.wsTotal++;
  if (allClients.size > STATS.peak) STATS.peak = allClients.size;

  let buf = Buffer.alloc(0), parts = [], partOp = 0, partLen = 0, closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    allClients.delete(client);
    clearInterval(pinger);
    try { leave(client); } catch {}
    try { socket.destroy(); } catch {}
  };

  const pinger = setInterval(() => {
    if (!client.alive) return close();
    client.alive = false;
    try { socket.write(frame(9)); } catch {}
  }, 25000);

  socket.on('data', chunk => {
    client.alive = true;
    buf = Buffer.concat([buf, chunk]);

    while (true) {
      if (buf.length < 2) return;
      const b0 = buf[0], b1 = buf[1];
      const fin = !!(b0 & 0x80), op = b0 & 0x0f, masked = !!(b1 & 0x80);
      let len = b1 & 0x7f, off = 2;

      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        const big = buf.readBigUInt64BE(2);
        if (big > BigInt(MAX_PAYLOAD)) return close();
        len = Number(big); off = 10;
      }

      if (!masked || len > MAX_PAYLOAD) return close();
      if (buf.length < off + 4 + len) return;

      const mask = buf.subarray(off, off + 4);
      const data = Buffer.from(buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(off + 4 + len);

      if (op === 8) { try { socket.write(frame(8, data.subarray(0, 2))); } catch {} return close(); }
      if (op === 9) { try { socket.write(frame(10, data)); } catch {} continue; }
      if (op === 10) continue;

      if (op === 0 || op === 1 || op === 2) {
        if (op !== 0) { parts = []; partOp = op; partLen = 0; }
        parts.push(data);
        partLen += data.length;
        if (partLen > MAX_PAYLOAD) return close();

        if (fin) {
          const msg = Buffer.concat(parts);
          parts = [];
          if (partOp === 1) {
            let m = null;
            try { m = JSON.parse(msg.toString('utf8')); } catch {}
            if (m) handle(client, m).catch(err => console.error('handle error:', err && err.message));
          }
        }
        continue;
      }
      return close();
    }
  });

  socket.on('close', close);
  socket.on('end', close);
  socket.on('error', close);
}

module.exports = { attach, wsAccept };
