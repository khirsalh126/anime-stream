// الـ API الداخلي: نفس مسارات الـ API القديم (khir123-khir) بس بيشتغل جوه السيرفر من غير طلبات HTTP
//   /search?q=  /latest?page=&limit=  /anime/:id  /anime/:id/episodes
//   /anime/:id/episode/:ep  /servers  /pixeldrain[?quality=]  /links[?quality=]  /api/download?link=
const { UPSTREAM, AL, UA, LOCAL_API } = require('./config');
const S = require('./source');

const clampInt = (v, def, min, max) => Math.min(Math.max(parseInt(v, 10) || def, min), max);
const ok = body => ({ status: 200, body });
const err = (status, error, extra) => ({ status, body: Object.assign({ success: false, error }, extra || {}) });

async function route(pth) {
  const u = new URL(pth, 'http://local');
  // الموقع ساعات بيبعت المسار بـ /api في أوله
  const p = u.pathname.replace(/^\/api(?=\/(search|latest|anime|diag)(\/|$))/, '');
  const q = u.searchParams;
  let m;

  if (p === '/' || p === '') {
    return ok({ name: 'Anime Search & Pixeldrain API (built-in)', status: 'online' });
  }

  if (p === '/diag') {
    return ok(await S.diag(String(q.get('q') || 'naruto').trim() || 'naruto'));
  }

  if (p === '/search') {
    const query = String(q.get('q') || '').trim();
    if (!query) return err(400, 'Missing search query. Use ?q=anime');
    const results = await S.searchAnime(query, clampInt(q.get('limit'), 30, 1, 100));
    return ok({
      success: true, query, total: results.length,
      results: results.map(a => ({ id: a._firestore_id, name: a.name || a.title || a.name_en || null, type: a.type || null, index: a._index }))
    });
  }

  if (p === '/latest') {
    const latest = await S.getLatestAnime(Math.max(parseInt(q.get('page'), 10) || 0, 0), clampInt(q.get('limit'), 50, 1, 100));
    return ok(Object.assign({ success: true }, latest));
  }

  if ((m = p.match(/^\/anime\/([^/]+)\/?$/))) {
    const id = decodeURIComponent(m[1]);
    const anime = await S.getAnimeDocument(id);
    if (!anime) return err(404, 'Anime not found');
    return ok({ success: true, id, anime });
  }

  if ((m = p.match(/^\/anime\/([^/]+)\/episodes\/?$/))) {
    const id = decodeURIComponent(m[1]);
    const episodes = await S.getEpisodes(id);
    return ok({ success: true, anime_id: id, total: episodes.length, episodes });
  }

  if ((m = p.match(/^\/anime\/([^/]+)\/episode\/([^/]+)(?:\/(servers|pixeldrain|links))?\/?$/))) {
    const id = decodeURIComponent(m[1]);
    const ep = decodeURIComponent(m[2]);
    const kind = m[3] || '';

    const episodes = await S.getEpisodes(id);
    const episode = S.findEpisode(episodes, ep);
    if (!episode) return err(404, 'Episode not found');

    if (!kind) return ok({ success: true, anime_id: id, episode_id: ep, episode });

    const servers = await S.getServers(id, ep);

    if (kind === 'servers') {
      return ok({ success: true, anime_id: id, episode_id: ep, total: servers.length, servers });
    }

    const quality = q.get('quality');
    const want = quality ? S.qualityNumber(quality) : 0;
    const match = item => want
      ? S.qualityNumber(item.quality_num || item.quality) === want
      : String(item.quality).toLowerCase() === String(quality).toLowerCase();

    if (kind === 'pixeldrain') {
      const results = S.getPixeldrainServers(servers);
      if (quality) {
        const selected = results.find(match);
        if (!selected) return err(404, 'Quality not found', { available_qualities: results.map(x => x.quality) });
        return ok({ success: true, anime_id: id, episode_id: ep, episode, result: selected });
      }
      return ok({ success: true, anime_id: id, episode_id: ep, total: results.length, results });
    }

    // links: كل السيرفرات
    const all = S.getAllServerLinks(servers);
    const available_qualities = [...new Set(all.map(x => x.quality_num).filter(Boolean))].sort((a, b) => b - a).map(n => n + 'p');
    if (quality) {
      const selected = all.filter(match);
      if (!selected.length) return err(404, 'Quality not found', { available_qualities });
      return ok({ success: true, anime_id: id, episode_id: ep, quality: want ? want + 'p' : quality, total: selected.length, results: selected });
    }
    return ok({ success: true, anime_id: id, episode_id: ep, total: all.length, available_qualities, results: all });
  }

  if (p === '/api/download') {
    const link = String(q.get('link') || '').trim();
    if (!link || !S.isPixeldrain(link)) return err(400, 'A valid Pixeldrain link is required');
    try { return ok(Object.assign({ success: true, original: link }, S.extractPixeldrain(link))); }
    catch (e) { return err(400, e.message); }
  }

  return err(404, 'Endpoint not found');
}

// apiFetch(path): بديل fetch(UPSTREAM + path) — بيرجّع { ok, status, json(), text() }
// لو متغير البيئة UPSTREAM متحدد، بيكلّم الـ API الخارجي زي الأول
async function apiFetch(pth) {
  if (!LOCAL_API) {
    return fetch(UPSTREAM + pth, { headers: { 'Accept-Language': AL, 'User-Agent': UA }, redirect: 'follow' });
  }
  let r;
  try { r = await route(pth); }
  catch (e) {
    console.error('api', pth, e.message);
    r = err(e.status || 502, 'Upstream request failed');
  }
  const text = JSON.stringify(r.body);
  return {
    ok: r.status >= 200 && r.status < 300,
    status: r.status,
    json: async () => JSON.parse(text),
    text: async () => text
  };
}

module.exports = { apiFetch };
