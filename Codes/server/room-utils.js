// أدوات الغرف ورسائل WebSocket

function ownerOf(c) {
  return c.user ? 'u:' + c.user.key : (c.token ? 't:' + c.token : null);
}

function historyFor(room, c) {
  const o = ownerOf(c);
  return room.chat.map(m => ({ from: m.from, text: m.text, ts: m.ts, mine: !!o && m.owner === o }));
}

function validMeta(m) {
  if (!m || typeof m !== 'object') return null;
  const id = clean(m.id, 200);
  const idx = Number(m.idx), n = Number(m.n);
  if (!id || !Number.isInteger(idx) || !Number.isInteger(n)) return null;
  if (idx < 0 || n < 1 || idx >= n || n > 100000) return null;
  return { id, idx, n };
}

function frame(opcode, payload = Buffer.alloc(0)) {
  const len = payload.length;
  let head;
  if (len < 126) head = Buffer.from([0x80 | opcode, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, payload]);
}

function send(client, data) {
  if (!client.socket.destroyed && client.socket.writable) {
    client.socket.write(frame(1, Buffer.from(JSON.stringify(data))));
  }
}

function broadcast(room, data) {
  for (const client of room.clients.values()) send(client, data);
}

function usersList(room) {
  return [...room.clients.values()].map(c => ({
    id: c.id, name: c.name, admin: c.id === room.adminId, mic: !!c.mic
  }));
}

function currentTime(room) {
  const s = room.state;
  return s.playing ? s.time + (Date.now() - s.at) / 1000 : s.time;
}

function snapshot(room) {
  return { playing: room.state.playing, time: currentTime(room) };
}

function systemMessage(room, text) {
  broadcast(room, { t: 'sys', text });
}

function clean(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

module.exports = { broadcast, clean, currentTime, frame, historyFor, ownerOf, send, snapshot, systemMessage, usersList, validMeta };
