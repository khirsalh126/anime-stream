// معالجة وفحص روابط الفيديو
const { UA } = require('./config');

function isPrivateHost(hostname) {
  const h = String(hostname).toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h === '::' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) {
    if (h.includes(':')) return true;
  }
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function normalizeVideoUrl(value) {
  try {
    const u = new URL(String(value).trim());
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    if (!u.hostname || u.username || u.password) return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'pixeldrain.com' || host === 'pixeldrain.net' || host === 'pixeldrain.dev') {
      const match = u.pathname.match(/^\/(?:api\/file|u|file)\/([a-zA-Z0-9_-]+)\/?$/);
      if (match) return 'https://' + host + '/api/file/' + match[1];
    }
    if (host === 'drive.google.com') {
      let id = null;
      const m1 = u.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (m1) id = m1[1];
      else if (u.pathname === '/open' || u.pathname === '/uc') id = u.searchParams.get('id');
      if (id && /^[a-zA-Z0-9_-]+$/.test(id)) return 'https://drive.google.com/uc?export=download&id=' + id;
    }
    if (host === 'dropbox.com') {
      u.searchParams.delete('dl');
      u.searchParams.set('raw', '1');
      return u.toString();
    }
    return u.toString();
  } catch {
    return null;
  }
}

function detectMagic(buffer) {
  if (!buffer || buffer.length < 4) return null;
  const ascii = (a, b) => buffer.toString('latin1', a, b);
  if (ascii(0, 7) === '#EXTM3U') return 'hls';
  if (buffer.length >= 12 && ascii(4, 8) === 'ftyp') return 'video';
  if (buffer.length >= 12 && ['moov', 'mdat', 'free', 'wide', 'skip'].includes(ascii(4, 8))) return 'video';
  if (buffer[0] === 0x1A && buffer[1] === 0x45 && buffer[2] === 0xDF && buffer[3] === 0xA3) return 'video';
  if (ascii(0, 4) === 'OggS') return 'video';
  if (buffer.length >= 12 && ascii(0, 4) === 'RIFF' && ['AVI ', 'WAVE'].includes(ascii(8, 12))) return 'video';
  if (ascii(0, 3) === 'FLV') return 'video';
  if (buffer[0] === 0x30 && buffer[1] === 0x26 && buffer[2] === 0xB2 && buffer[3] === 0x75) return 'video';
  if (ascii(0, 3) === 'ID3' || ascii(0, 4) === 'fLaC') return 'video';
  if (buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0) return 'video';
  if (buffer[0] === 0x47 && buffer.length >= 188 && (buffer.length < 189 || buffer[188] === 0x47)) return 'video';
  if (buffer[0] === 0x00 && buffer[1] === 0x00 && buffer[2] === 0x01 && [0xB3, 0xBA, 0xB0].includes(buffer[3])) return 'video';
  return null;
}

function looksLikeText(buffer) {
  const s = buffer.toString('utf8', 0, Math.min(buffer.length, 300)).trimStart().toLowerCase();
  return (
    s.startsWith('<!doctype') ||
    s.startsWith('<html') ||
    s.startsWith('<?xml') ||
    s.startsWith('<head') ||
    s.startsWith('{') ||
    s.startsWith('[')
  );
}

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|ogv|ogg|avi|ts|mpg|mpeg|3gp|wmv|flv|mp3|m4a|aac|wav|flac|opus)(?:$|[?#])/i;
const VIDEO_APP_TYPES = new Set([
  'application/ogg', 'application/mp4', 'application/x-mp4', 'application/x-matroska',
  'application/vnd.apple.mpegurl', 'application/x-mpegurl', 'application/mpegurl',
  'application/mpeg', 'application/x-msvideo', 'application/vnd.ms-asf', 'application/x-shockwave-flash'
]);

async function probeVideoUrl(input) {
  const url = normalizeVideoUrl(input);
  if (!url) return { ok: false, message: 'الرابط غير صالح. استخدم HTTP أو HTTPS.' };
  if (isPrivateHost(new URL(url).hostname)) return { ok: false, message: 'هذا الرابط غير مسموح به.' };

  const guessHls = /\.m3u8(?:$|[?#])/i.test(url);
  const unverified = () => ({ ok: true, url, type: guessHls ? 'hls' : 'video', unverified: true });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Range: 'bytes=0-2047',
        'User-Agent': UA,
        Accept: 'video/*,audio/*,application/vnd.apple.mpegurl,*/*;q=0.8'
      },
      redirect: 'follow',
      signal: controller.signal
    });

    const stop = () => { try { response.body?.cancel().catch(() => {}); } catch {} };

    let finalUrl;
    try { finalUrl = new URL(response.url || url); }
    catch { stop(); return unverified(); }

    if (!['http:', 'https:'].includes(finalUrl.protocol) || isPrivateHost(finalUrl.hostname)) {
      stop();
      return { ok: false, message: 'الرابط النهائي غير مسموح به.' };
    }

    const status = response.status;
    if (status === 404 || status === 410) {
      stop();
      return { ok: false, message: 'الملف غير موجود أو تم حذفه (كود ' + status + ').' };
    }
    if (!(status >= 200 && status < 300)) {
      stop();
      return unverified();
    }

    const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const pth = finalUrl.pathname.toLowerCase();

    if (type.startsWith('image/') || type.includes('text/html') || type.includes('application/json') || type.includes('xml')) {
      stop();
      return { ok: false, message: 'الرابط يرجع صورة أو صفحة ويب أو بيانات، وليس فيديو مباشر.' };
    }
    if (type.includes('mpegurl') || pth.endsWith('.m3u8')) {
      stop();
      return { ok: true, url, type: 'hls' };
    }
    if (type.startsWith('video/') || type.startsWith('audio/') || VIDEO_APP_TYPES.has(type)) {
      stop();
      return { ok: true, url, type: 'video', contentType: type };
    }

    const reader = response.body?.getReader();
    if (!reader) { stop(); return unverified(); }

    let sample = Buffer.alloc(0);
    try {
      const result = await reader.read();
      if (result.value) sample = Buffer.from(result.value).subarray(0, 2048);
    } finally {
      try { await reader.cancel(); } catch {}
    }

    const magic = detectMagic(sample);
    if (magic === 'hls') return { ok: true, url, type: 'hls' };
    if (magic) return { ok: true, url, type: 'video', contentType: type };
    if (looksLikeText(sample)) return { ok: false, message: 'الرابط يرجع صفحة ويب أو بيانات، وليس فيديو مباشر.' };
    if (VIDEO_EXT.test(finalUrl.pathname) || VIDEO_EXT.test(url)) return { ok: true, url, type: 'video', contentType: type };

    return unverified();
  } catch (error) {
    if (error.name !== 'AbortError') console.error('Video probe error:', error.message);
    return unverified();
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

async function probeAny(raw) {
  const v = String(raw || '').trim();
  if (/^\/api\/\S*$/.test(v) && !v.includes('..')) return { ok: true, url: v, type: 'video', local: true };
  return probeVideoUrl(v);
}

module.exports = { isPrivateHost, normalizeVideoUrl, probeAny };
