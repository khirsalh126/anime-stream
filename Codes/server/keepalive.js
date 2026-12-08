// بينبّه نفسه كل 10 دقايق عشان Render ما ينيمش السيرفر
// (مش بيصحّي سيرفر نايم فعلًا؛ استخدم UptimeRobot أو cron-job.org كمان)
const https = require('https');

const BASE = (process.env.KEEPALIVE_URL || process.env.RENDER_EXTERNAL_URL || 'https://anime-stream-lem5.onrender.com').replace(/\/+$/, '');
const EVERY = 10 * 60 * 1000;

function ping() {
  const req = https.get(BASE + '/manifest.webmanifest', res => {
    res.resume();
    console.log('keepalive:', res.statusCode);
  });
  req.on('error', e => console.log('keepalive failed:', e.message));
  req.setTimeout(20000, () => req.destroy());
}

setInterval(ping, EVERY).unref();
setTimeout(ping, 60 * 1000).unref();

module.exports = { ping };
