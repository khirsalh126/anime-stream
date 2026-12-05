// الحالة المشتركة (الغرف والإحصائيات والعملاء)

const rooms = new Map();

const STATS = { start: Date.now(), requests: 0, api: 0, wsTotal: 0, peak: 0, roomsCreated: 0, messages: 0, logins: 0, registers: 0 };
const allClients = new Set();

module.exports = { STATS, allClients, rooms };
