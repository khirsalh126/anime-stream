// تطبيع بيانات الأنمي من السيرفر الأصلي
const { AL, UA, UPSTREAM } = require('./config');
const { apiFetch } = require('./local-api');
const { isPrivateHost, normalizeVideoUrl } = require('./links');

async function upJson(pth) {
  const r = await apiFetch(pth);
  if (!r.ok) throw new Error('upstream ' + r.status);
  return r.json();
}

function resolveImgUrl(val) {
  if (!val) return '';
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith('/')) return UPSTREAM + s;
    return UPSTREAM + '/' + s;
  }
  if (typeof val === 'object') {
    return resolveImgUrl(val.large || val.medium || val.small || val.url || val.uri || '');
  }
  return '';
}

function pickPoster(obj, large = false) {
  if (!obj || typeof obj !== 'object') return '';
  const candidates = large
    ? [obj.posterLarge, obj.poster?.large, obj.aniList_poster?.large, obj.poster_uri, obj.poster, obj.image, obj.cover, obj.thumbnail, obj.poster?.medium, obj.aniList_poster?.medium]
    : [obj.poster?.medium, obj.aniList_poster?.medium, obj.poster_uri, obj.poster, obj.image, obj.cover, obj.thumbnail, obj.poster?.large, obj.aniList_poster?.large];
  for (const c of candidates) {
    const u = resolveImgUrl(c);
    if (u) return u;
  }
  return '';
}

const metaCache = new Map();
async function getAnimeMetaCached(animeId) {
  const key = String(animeId);
  const hit = metaCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.data;
  try {
    const root = await upJson('/anime/' + encodeURIComponent(key));
    const a = root?.anime && typeof root.anime === 'object' ? root.anime : root;
    const d = a?.details && typeof a.details === 'object' ? a.details : {};
    const scoreRaw = a?.malScore ?? d?.mal_mean ?? a?.mal_mean ?? a?.rating?.rate ?? a?.average_rate ?? null;
    const data = {
      poster: pickPoster(a, false) || pickPoster(a, true),
      malScore: typeof scoreRaw === 'number' ? Number(scoreRaw.toFixed(2)) : (Number(scoreRaw) || null)
    };
    if (metaCache.size > 1000) metaCache.clear();
    metaCache.set(key, { data, exp: Date.now() + 15 * 60000 });
    return data;
  } catch {
    return { poster: '', malScore: null };
  }
}

async function mapWithConcurrency(list, limitCount, fn) {
  const out = new Array(list.length);
  let i = 0;
  async function worker() {
    while (i < list.length) {
      const idx = i++;
      out[idx] = await fn(list[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limitCount, list.length) }, worker));
  return out;
}

async function normalizeSearch(raw, page = 0) {
  const list = Array.isArray(raw) ? raw
    : Array.isArray(raw?.items) ? raw.items
    : Array.isArray(raw?.results) ? raw.results
    : Array.isArray(raw?.data) ? raw.data
    : [];

  const items = await mapWithConcurrency(list, 6, async (it, idx) => {
    const id = String(it?.id ?? it?._firestore_id ?? it?.objectID ?? it?.anime_id ?? idx);
    const title = String(it?.title ?? it?.name ?? it?.name_en ?? it?.english_title ?? id);
    let poster = pickPoster(it, false) || pickPoster(it, true);
    const scoreRaw = it?.malScore ?? it?.details?.mal_mean ?? it?.rating?.rate ?? it?.average_rate ?? null;
    let malScore = typeof scoreRaw === 'number' ? Number(scoreRaw.toFixed(2)) : (Number(scoreRaw) || null);
    const kind = it?.kind ?? it?.type ?? '';

    if (!poster) {
      const extra = await getAnimeMetaCached(id);
      if (extra.poster) poster = extra.poster;
      if (malScore == null && extra.malScore != null) malScore = extra.malScore;
    }

    return { id, title, poster, malScore, kind };
  });

  const nbHits = Number(raw?.nbHits ?? raw?.total ?? items.length) || items.length;
  const hasMore = typeof raw?.hasMore === 'boolean' ? raw.hasMore : false;
  return { items, nbHits, hasMore, page };
}

function parseEpCount(val) {
  if (typeof val === 'number') return val;
  const m = String(val || '').match(/\d+/);
  return m ? Number(m[0]) : 0;
}

async function normalizeAnime(animeId) {
  const aid = encodeURIComponent(animeId);
  const [infoRes, epsRes] = await Promise.allSettled([
    upJson('/anime/' + aid),
    upJson('/anime/' + aid + '/episodes')
  ]);

  if (infoRes.status !== 'fulfilled') throw infoRes.reason;
  const root = infoRes.value;
  const a = root?.anime && typeof root.anime === 'object' ? root.anime : root;
  const d = a?.details && typeof a.details === 'object' ? a.details : {};

  let rawEps = [];
  if (epsRes.status === 'fulfilled') {
    const ev = epsRes.value;
    rawEps = Array.isArray(ev) ? ev
      : Array.isArray(ev?.episodes) ? ev.episodes
      : Array.isArray(ev?.results) ? ev.results
      : Array.isArray(ev?.data) ? ev.data
      : [];
  }
  if (!rawEps.length && Array.isArray(a?.episodes)) rawEps = a.episodes;

  const episodes = rawEps.map((e, i) => {
    if (e && typeof e === 'object') {
      const id = String(e.doc_id ?? e.id ?? e.episode_id ?? e.episodeId ?? e.number ?? e.episode ?? (i + 1));
      const number = e.number ?? e.episode ?? e.doc_id ?? e.id ?? (i + 1);
      const title = e.title ?? e.name ?? '';
      return { id, number, title };
    }
    return { id: String(e), number: e };
  });

  const poster = pickPoster(a, false);
  const posterLarge = pickPoster(a, true) || poster;
  const scoreRaw = a?.malScore ?? d?.mal_mean ?? a?.mal_mean ?? a?.rating?.rate ?? a?.average_rate ?? null;
  const malScore = typeof scoreRaw === 'number' ? Number(scoreRaw.toFixed(2)) : (Number(scoreRaw) || null);
  const episodeCount = episodes.length || parseEpCount(d?.eps_num ?? a?.episodeCount ?? a?.episodes_count);

  return {
    id: String(a?.id ?? animeId),
    title: String(a?.title ?? a?.name ?? d?.english_title ?? animeId),
    poster,
    posterLarge,
    malScore,
    kind: a?.kind ?? a?.type ?? '',
    year: d?.year ?? a?.year ?? '',
    state: d?.state ?? a?.state ?? '',
    episodeCount,
    tags: Array.isArray(a?.tags) ? a.tags : [],
    studios: Array.isArray(d?.studio) ? d.studio : (Array.isArray(a?.studios) ? a.studios : []),
    plot: a?.plot ?? a?.story ?? a?.description ?? '',
    plotEn: a?.plotEn ?? '',
    episodes
  };
}

function extractPixeldrainRows(j, qualityFilter = '') {
  let rows = [];
  if (Array.isArray(j)) rows = j;
  else if (j?.result && typeof j.result === 'object') rows = [j.result];
  else if (Array.isArray(j?.results)) rows = j.results;
  else if (Array.isArray(j?.links)) rows = j.links;
  else if (Array.isArray(j?.data)) rows = j.data;
  else if (Array.isArray(j?.servers)) rows = j.servers;

  if (qualityFilter) {
    const qNorm = String(qualityFilter).toLowerCase().replace(/p$/, '');
    const filtered = rows.filter(x => {
      const rq = String(x?.quality ?? '').toLowerCase().replace(/p$/, '');
      return rq === qNorm || String(x?.quality ?? '').toLowerCase() === String(qualityFilter).toLowerCase();
    });
    if (filtered.length) rows = filtered;
  }
  return rows;
}

const STREAM_RE = /^\/api\/anime\/([^/?]+)\/episode\/([^/?]+)\/stream(?:\?(.*))?$/;
const streamCache = new Map();

async function resolvePixeldrainUrl(animeIdRaw, episodeIdRaw, quality = '') {
  const key = animeIdRaw + '|' + episodeIdRaw + '|' + quality;
  const hit = streamCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.url;

  const pth = '/anime/' + animeIdRaw + '/episode/' + episodeIdRaw + '/pixeldrain' +
    (quality ? '?quality=' + encodeURIComponent(quality) : '');
  const j = await upJson(pth);
  const rows = extractPixeldrainRows(j, quality);
  const pick = rows.find(r => r && (r.direct || r.link || r.url || r.file || r.src)) || rows[0];
  if (!pick) throw new Error('no pixeldrain results');

  const url = (pick.direct && normalizeVideoUrl(pick.direct)) ||
    normalizeVideoUrl(pick.link || pick.url || pick.file || pick.src || '');
  if (!url) throw new Error('bad link');
  if (isPrivateHost(new URL(url).hostname)) throw new Error('private host');

  if (streamCache.size > 500) streamCache.clear();
  streamCache.set(key, { url, exp: Date.now() + 5 * 60000 });
  return url;
}

async function resolveTarget(reqUrl) {
  const m = reqUrl.match(STREAM_RE);
  if (m) {
    const quality = new URLSearchParams(m[3] || '').get('quality') || '';
    return { url: await resolvePixeldrainUrl(m[1], m[2], quality), external: true };
  }
  const u = new URL(reqUrl, 'http://localhost');
  if (u.pathname === '/api/download') {
    const rawLink = u.searchParams.get('link') || '';
    const norm = normalizeVideoUrl(rawLink);
    if (!norm || isPrivateHost(new URL(norm).hostname)) throw new Error('bad download link');
    return { url: norm, external: true };
  }
  const path = reqUrl.replace(/^\/api(?=\/|\?|$)/, '') || '/';
  return { url: UPSTREAM + path, path, external: false };
}

// ===== موعد الحلقة الجاية (من AniList) =====
const nextAirCache = new Map();
// "Season 2" و "2nd Season" و "2" كلهم بيتحولوا لنفس الشكل
const normTitle = x => String(x || '').toLowerCase()
  .replace(/\b(\d+)(?:st|nd|rd|th)\s+season\b/g, '$1')
  .replace(/\bseason\s*(\d+)\b/g, '$1')
  .replace(/[^a-z0-9\u0600-\u06ff]+/g, '');

async function nextAiring(title) {
  const key = normTitle(title);
  if (!key) return { next: null };
  const hit = nextAirCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.data;

  let data = { next: null };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
      body: JSON.stringify({
        query: 'query($s:String){Media(search:$s,type:ANIME,status:RELEASING,sort:SEARCH_MATCH){title{romaji english} synonyms nextAiringEpisode{airingAt episode}}}',
        variables: { s: String(title).slice(0, 200) }
      }),
      signal: ctrl.signal
    });
    const j = await r.json().catch(() => null);
    const m = j && j.data && j.data.Media;
    const n = m && m.nextAiringEpisode;
    if (m && n && n.airingAt) {
      // نتأكد إن الأنمي اللي رجع هو نفسه (الاسم متقارب) عشان ما نعرضش عداد أنمي تاني
      const names = [m.title && m.title.romaji, m.title && m.title.english].concat(m.synonyms || []).map(normTitle).filter(Boolean);
      if (!names.some(x => x === key || x.includes(key) || key.includes(x))) data = { next: null };
      else {
        data = { next: { episode: n.episode, airingAt: n.airingAt } };
      }
    }
    // نخزّن النتيجة بس لو الرد سليم (حتى لو مفيش موعد)، وإلا نعيد المحاولة بعدين
    if (r.ok) {
      if (nextAirCache.size > 500) nextAirCache.clear();
      nextAirCache.set(key, { data, exp: Date.now() + 30 * 60000 });
    }
  } catch {}
  clearTimeout(timer);
  return data;
}

// ===== الأعمال المرتبطة (المواسم / الأفلام / OVA / ONA) من علاقات AniList =====
const seasonsCache = new Map();
const TV_FORMATS = ['TV', 'TV_SHORT', 'ONA'];
// أنواع العلاقات اللي بنعتبرها "نفس السلسلة"
const REL_TYPES = ['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY', 'SPIN_OFF', 'ALTERNATIVE', 'SUMMARY', 'COMPILATION'];
// ترتيب الأنواع لما أكتر من عمل يبقوا في نفس التاريخ (المسلسل الأول، وبعده الفيلم، وبعده الـ OVA/ONA/الخاص)
const FMT_ORDER = { TV: 0, TV_SHORT: 1, MOVIE: 2, OVA: 3, ONA: 4, SPECIAL: 5, MUSIC: 6 };
const MAX_RELATED = 30;

const dStamp = d => { d = d || {}; return (d.year || 0) * 10000 + (d.month || 0) * 100 + (d.day || 0); };

// يختار الموسم السابق (آخر prequel) والتالي (أول sequel) من علاقات الأنمي. (محفوظة للتوافق)
function pickSeasonEdges(media) {
  const edges = (media && media.relations && media.relations.edges) || [];
  const pick = (type, latest) => {
    const list = edges.filter(e => e && e.relationType === type && e.node && e.node.type === 'ANIME');
    const pool = list.filter(e => TV_FORMATS.includes(e.node.format));
    const use = pool.length ? pool : list;
    if (!use.length) return null;
    use.sort((a, b) => latest ? dStamp(b.node.startDate) - dStamp(a.node.startDate) : dStamp(a.node.startDate) - dStamp(b.node.startDate));
    const t = use[0].node.title || {};
    return [t.english, t.romaji].filter(Boolean);
  };
  return { prev: pick('PREQUEL', true), next: pick('SEQUEL', false) };
}

// ترتيب بتاريخ النزول. جوه كل سنة: المسلسلات بالتاريخ، وأي فيلم/OVA/ONA/خاص في نفس السنة بيتجمعوا جنب بعض
const isMain = f => f === 'TV' || f === 'TV_SHORT';
function sortRelated(list) {
  const byDate = (a, b) => {
    const ma = a.start.month || 0, mb = b.start.month || 0;
    if (ma !== mb) return ma - mb;
    const da = a.start.day || 0, db = b.start.day || 0;
    if (da !== db) return da - db;
    const fa = FMT_ORDER[a.format] != null ? FMT_ORDER[a.format] : 9;
    const fb = FMT_ORDER[b.format] != null ? FMT_ORDER[b.format] : 9;
    if (fa !== fb) return fa - fb;
    return (a.id || 0) - (b.id || 0);
  };
  const years = new Map();
  for (const it of list) {
    const y = it.start.year || 9999;
    if (!years.has(y)) years.set(y, []);
    years.get(y).push(it);
  }
  const out = [];
  for (const y of [...years.keys()].sort((a, b) => a - b)) {
    const g = years.get(y).sort(byDate);
    const extras = g.filter(x => !isMain(x.format));
    if (!extras.length || extras.length === g.length) { out.push(...g); continue; }
    const first = g.findIndex(x => !isMain(x.format));
    const mains = g.filter(x => isMain(x.format));
    // نحط كتلة الإضافات مكان أول واحد فيهم، فتبقى ملزوقة في بعض
    const before = g.slice(0, first).filter(x => isMain(x.format));
    const after = mains.slice(before.length);
    out.push(...before, ...extras, ...after);
  }
  return out;
}

async function anilistQuery(query, variables, signal) {
  const go = () => fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ query, variables }),
    signal
  });
  let r = await go();
  // AniList بيحدّ الطلبات (429): نستنى شوية ونعيد المحاولة مرتين
  for (let i = 0; i < 2 && r.status === 429; i++) {
    const w = Math.min(Number(r.headers.get('retry-after')) || 2, 5);
    await new Promise(res => setTimeout(res, w * 1000));
    r = await go();
  }
  const j = await r.json().catch(() => null);
  return { ok: r.ok, data: j && j.data };
}

const REL_FIELDS = 'id type format episodes title{romaji english} synonyms startDate{year month day} relations{edges{relationType node{id type format episodes title{romaji english} startDate{year month day}}}}';

// يمشي على شبكة العلاقات (BFS) لحد ما يجمع كل الأعمال المرتبطة
async function collectRelated(rootMedia, signal) {
  const seen = new Map();   // id -> node
  const edgeList = [], edgeKeys = new Set();   // كل العلاقات: from -> to
  const expanded = new Set();
  const addEdges = m => {
    for (const e of ((m.relations && m.relations.edges) || [])) {
      if (!e || !e.node || e.node.type !== 'ANIME' || !REL_TYPES.includes(e.relationType)) continue;
      if (!seen.has(e.node.id)) seen.set(e.node.id, e.node);
      const k = m.id + '>' + e.relationType + '>' + e.node.id;
      if (!edgeKeys.has(k)) { edgeKeys.add(k); edgeList.push({ from: m.id, type: e.relationType, to: e.node.id }); }
    }
  };
  seen.set(rootMedia.id, rootMedia);
  expanded.add(rootMedia.id);
  addEdges(rootMedia);
  // 4 جولات كحد أقصى، كل جولة بتجيب علاقات الأعمال الجديدة في طلب واحد
  for (let round = 0; round < 4 && seen.size < MAX_RELATED; round++) {
    const todo = [...seen.keys()].filter(id => !expanded.has(id)).slice(0, 12);
    if (!todo.length) break;
    const q = 'query{' + todo.map((id, i) => 'a' + i + ':Media(id:' + id + ',type:ANIME){' + REL_FIELDS + '}').join(' ') + '}';
    const r = await anilistQuery(q, {}, signal);
    todo.forEach(id => expanded.add(id));
    if (!r.data) continue;
    todo.forEach((id, i) => { const m = r.data['a' + i]; if (m) { seen.set(id, Object.assign(seen.get(id) || {}, m)); addEdges(m); } });
  }
  const direct = {};
  for (const e of ((rootMedia.relations && rootMedia.relations.edges) || [])) {
    if (e && e.node && e.node.type === 'ANIME' && REL_TYPES.includes(e.relationType)) direct[e.node.id] = e.relationType;
  }
  return { nodes: [...seen.values()].slice(0, MAX_RELATED), direct, edges: edgeList };
}

// أول نتيجة بحث اسمها مطابق (أو قريب جداً) لأحد الأسماء، وإلا null (أحسن من إننا نعرض أنمي غلط)
function matchItem(items, names) {
  const keys = (names || []).map(normTitle).filter(Boolean);
  for (const it of (items || [])) {
    const k = normTitle(it && it.title);
    if (k && keys.some(x => x === k || x.includes(k) || k.includes(x))) return it;
  }
  return null;
}

// بيدوّر على العمل في الموقع: أول حاجة اسم مطابق بالظبط (عشان "Hunter x Hunter" ميطلعش نسخة 2011)، وبعدين مطابقة تقريبية
const siteCache = new Map();
async function findOnSite(names) {
  const ck = (names || []).map(normTitle).join('|');
  const h = siteCache.get(ck);
  if (h && h.exp > Date.now()) return h.v;
  const v = await findOnSiteRaw(names);
  if (siteCache.size > 800) siteCache.clear();
  siteCache.set(ck, { v, exp: Date.now() + 12 * 3600000 });
  return v;
}
async function findOnSiteRaw(names) {
  const keys = (names || []).map(normTitle).filter(Boolean);
  let loose = null;
  for (const name of (names || [])) {
    try {
      const r = await computeNormalizedJson('/api/search?q=' + encodeURIComponent(name));
      const items = JSON.parse(r.body).items || [];
      const exact = items.find(it => it && it.id && keys.includes(normTitle(it.title)));
      if (exact) return { id: String(exact.id), title: exact.title, poster: exact.poster || '', kind: exact.kind || '' };
      if (!loose) { const h = matchItem(items, names); if (h && h.id) loose = { id: String(h.id), title: h.title, poster: h.poster || '', kind: h.kind || '' }; }
    } catch {}
  }
  return loose;
}

const REL_AR = { PREQUEL: 'السابق', SEQUEL: 'التالي', SUMMARY: 'ملخص', SIDE_STORY: 'قصة جانبية', SPIN_OFF: 'سبين أوف', ALTERNATIVE: 'نسخة بديلة', COMPILATION: 'تجميع', PARENT: 'الأصل' };
const FMT_AR = { TV: 'مسلسل', TV_SHORT: 'مسلسل قصير', MOVIE: 'فيلم', OVA: 'OVA', ONA: 'ONA', SPECIAL: 'خاص', MUSIC: 'موسيقى' };
// الشارة: لو العمل مرتبط مباشرة بالأنمي الحالي ناخد نوع العلاقة، وإلا نحدد بالتاريخ أو بنوع العمل
function relLabel(it, direct, curStart) {
  if (direct && REL_AR[direct]) return REL_AR[direct];
  if (!isMain(it.format)) return FMT_AR[it.format] || '';
  return dStamp(it.start) < dStamp(curStart) ? 'سابق' : 'لاحق';
}

// طلب واحد في المرة (والطلبات المتكررة لنفس العمل بتتشارك نفس النتيجة) عشان السيرفر ميتخنقش
const seasonsInflight = new Map();
let seasonsChain = Promise.resolve();
function seasonsOf(title, excludeId) {
  const k = normTitle(title) + '|' + excludeId;
  if (seasonsInflight.has(k)) return seasonsInflight.get(k);
  const run = seasonsChain.then(() => seasonsOfRaw(title, excludeId));
  seasonsChain = run.catch(() => {});
  seasonsInflight.set(k, run);
  run.finally(() => seasonsInflight.delete(k)).catch(() => {});
  return run;
}
async function seasonsOfRaw(title, excludeId) {
  const key = normTitle(title);
  const empty = { prev: null, next: null, extras: [], related: [], current: -1 };
  if (!key) return empty;
  const hit = seasonsCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.data;

  let data = empty, ok = false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    // نجيب أكتر من نتيجة ونختار المطابقة بالظبط (عشان موسم 2 ميتحسبش موسم 1)
    const s0 = await anilistQuery('query($s:String){Page(perPage:10){media(search:$s,type:ANIME,sort:SEARCH_MATCH){id title{romaji english} synonyms}}}', { s: String(title).slice(0, 200) }, ctrl.signal);
    const cands = (s0.data && s0.data.Page && s0.data.Page.media) || [];
    const best = cands.find(c => [c.title.romaji, c.title.english].concat(c.synonyms || []).some(n => normTitle(n) === key)) || cands[0];
    const r0 = best ? await anilistQuery('query($id:Int){Media(id:$id,type:ANIME){' + REL_FIELDS + '}}', { id: best.id }, ctrl.signal) : s0;
    ok = s0.ok && r0.ok;
    const m = r0.data && r0.data.Media;
    if (m) {
      const names = [m.title && m.title.romaji, m.title && m.title.english].concat(m.synonyms || []).map(normTitle).filter(Boolean);
      if (names.some(x => x === key || x.includes(key) || key.includes(x))) {
        const col = await collectRelated(m, ctrl.signal);
        const all = col.nodes;
        const items = all.map(n => ({
          id: n.id, format: n.format || '', eps: n.episodes || 0, start: n.startDate || {},
          names: [n.title && n.title.english, n.title && n.title.romaji].filter(Boolean)
        }));
        const sorted = sortRelated(items);
        // نجيب كل عمل من الموقع (لو مش موجود على الموقع بنتخطاه)
        // بنجيب بس الأعمال المهمة (المرتبطة مباشرة أو في سلسلة سابق/تالي) وبحد أقصى 14، وعلى دفعات صغيرة عشان نخفف الضغط
        const chainIds = new Set();
        for (const e of col.edges) if (e.type === 'PREQUEL' || e.type === 'SEQUEL') { chainIds.add(e.from); chainIds.add(e.to); }
        let budget = 14;
        const want = sorted.map(it => it.id === m.id || ((col.direct[it.id] || chainIds.has(it.id)) && budget-- > 0));
        const pool = async (arr, n, fn) => {
          const out = new Array(arr.length); let k = 0;
          await Promise.all(Array.from({ length: Math.min(n, arr.length) }, async () => { while (k < arr.length) { const j = k++; out[j] = await fn(arr[j], j); } }));
          return out;
        };
        const found = await pool(sorted, 4, async (it, i) => it.id === m.id ? { self: true } : (want[i] ? await findOnSite(it.names) : null));
        // أي نتيجة طلعت هي نفس الأنمي اللي المستخدم فاتحه نتجاهلها (مش بتبقى سابق/تالي لنفسه)
        found.forEach((f, i) => { if (f && !f.self && excludeId && String(f.id) === String(excludeId)) found[i] = null; });
        const related = [];
        let current = -1;
        sorted.forEach((it, i) => {
          const f = found[i];
          if (!f) return;
          const d = it.start || {};
          const row = f.self ? { self: true, id: null, title: (m.title.english || m.title.romaji), poster: '', kind: it.format }
            : { id: f.id, title: f.title, poster: f.poster, kind: f.kind || it.format };
          row.format = it.format;
          row.aid = it.id;
          row.eps = it.eps;
          row.rel = relLabel(it, col.direct[it.id], m.startDate);
          row.year = d.year || 0;
          row.month = d.month || 0;
          row.date = d.year ? [d.year, d.month ? String(d.month).padStart(2, '0') : '', d.day ? String(d.day).padStart(2, '0') : ''].filter(Boolean).join('-') : '';
          if (f.self) current = related.length;
          related.push(row);
        });
        // نتأكد إن الأعمال المكررة (نفس id على الموقع) تتعرض مرة واحدة
        const uniq = new Set();
        const clean = related.filter(x => { if (x.self) return true; if (uniq.has(x.id)) return false; uniq.add(x.id); return true; });
        current = clean.findIndex(x => x.self);
        // ===== السابق والتالي: بنمشي على سلسلة PREQUEL / SEQUEL بس (مش السبين أوف ولا النسخ البديلة) =====
        const byAid = new Map(clean.map(x => [x.aid, x]));
        const relTypes = new Map();   // aid -> أنواع العلاقات اللي داخلة عليه
        for (const e of col.edges) { if (!relTypes.has(e.to)) relTypes.set(e.to, new Set()); relTypes.get(e.to).add(e.type); }
        const isSummary = x => { const t = relTypes.get(x.aid); return !!(t && (t.has('SUMMARY') || t.has('COMPILATION'))); };
        // موسم حقيقي = TV، أو ONA/TV قصير بحلقات كتير (6+) ومش ملخص
        const isSeason = x => x.format === 'TV' || (['TV_SHORT', 'ONA'].includes(x.format) && (x.eps || 0) >= 6 && !isSummary(x));
        const stampOf = x => (x.year || 0) * 100 + (x.month || 0);
        const walk = (type, latest) => {
          let frontier = [m.id], fallback = [];
          const seenIds = new Set([m.id]);
          for (let depth = 0; depth < 4 && frontier.length; depth++) {
            const ids = [];
            for (const e of col.edges) if (e.type === type && frontier.includes(e.from) && !seenIds.has(e.to)) { seenIds.add(e.to); ids.push(e.to); }
            const rows = ids.map(id => byAid.get(id)).filter(Boolean);
            const pick = (rows.filter(r => isSeason(r)).length ? rows.filter(r => isSeason(r)) : []);
            const order = arr => arr.sort((x, y) => latest ? stampOf(y) - stampOf(x) : stampOf(x) - stampOf(y));
            if (pick.length) return order(pick)[0];
            if (rows.length && !fallback.length) fallback = order(rows.slice());
            frontier = ids;
          }
          return fallback[0] || null;
        };
        let prev = walk('PREQUEL', true);
        let next = walk('SEQUEL', false);
        // لو مفيش سلسلة PREQUEL/SEQUEL (زي نسخة 1999 و2011 اللي مربوطين كـ "نسخة بديلة"): أقرب موسم بالتاريخ قبل/بعد
        const cur = clean.find(x => x.self);
        const curStamp = dStamp(m.startDate);
        const seasonsSorted = clean.filter(x => !x.self && isSeason(x) && x.year).sort((x, y) => stampOf(x) - stampOf(y));
        const curKey = (m.startDate.year || 0) * 100 + (m.startDate.month || 0);
        if (!prev) { const l = seasonsSorted.filter(x => stampOf(x) < curKey); prev = l.length ? l[l.length - 1] : null; }
        if (!next) { const l = seasonsSorted.filter(x => stampOf(x) > curKey); next = l.length ? l[0] : null; }
        // ===== الخانة التالتة: ملخص / OVA / ONA / خاص اللي نزلوا بعد الأنمي الحالي لحد تاريخ التالي (+ شهر) =====
        const mIdx = (x, dm) => x.year ? x.year * 12 + (x.month || dm) : 0;
        const label = x => isSummary(x) ? 'ملخص' : (FMT_AR[x.format] || x.format || '');
        const low = (m.startDate.year || 0) * 12 + (m.startDate.month || 1);
        const high = next && next.year ? mIdx(next, 12) + 1 : Infinity;
        const extras = clean.filter(x => {
          if (x.self || (next && x.aid === next.aid) || (prev && x.aid === prev.aid) || isSeason(x)) return false;
          if (!(isSummary(x) || ['OVA', 'ONA', 'SPECIAL', 'TV_SHORT'].includes(x.format))) return false;
          const i = mIdx(x, 6);
          return i && low && i >= low && i <= high;
        }).sort((x, y) => mIdx(x, 6) - mIdx(y, 6)).slice(0, 6).map(x => Object.assign({}, x, { rel: label(x) }));
        data = { prev, next, extras, related: clean, current, dbg: { found: clean.length, nodes: all.length, edges: col.edges.length, v: 3 } };
      }
    }
  } catch (e) { ok = false; console.error('seasons error:', e && e.stack || e); data = Object.assign({}, empty, { error: String(e && e.message || e) }); }
  clearTimeout(timer);
  if (ok) {
    if (seasonsCache.size > 500) seasonsCache.clear();
    // النتيجة الفاضية نخزنها 5 دقايق بس (عشان لو كان فشل مؤقت يعيد المحاولة بسرعة)
    seasonsCache.set(key, { data, exp: Date.now() + ((data.prev || data.next) ? 6 * 3600000 : 5 * 60000) });
  }
  return data;
}

async function computeNormalizedJson(reqUrl) {
  const u = new URL(reqUrl, 'http://localhost');
  const p = u.pathname;

  if (p === '/api/seasons') {
    const t = (u.searchParams.get('title') || '').trim();
    return { status: 200, body: JSON.stringify(await seasonsOf(t, (u.searchParams.get('id') || '').trim())) };
  }

  if (p === '/api/next-air') {
    const t = (u.searchParams.get('title') || '').trim();
    return { status: 200, body: JSON.stringify(await nextAiring(t)) };
  }

  if (p === '/api/search') {
    const q = (u.searchParams.get('q') || '').trim();
    const page = Number(u.searchParams.get('page')) || 0;
    if (!q) return { status: 200, body: JSON.stringify({ items: [], nbHits: 0, hasMore: false, page }) };
    try {
      const raw = await upJson('/search?q=' + encodeURIComponent(q));
      return { status: 200, body: JSON.stringify(await normalizeSearch(raw, page)) };
    } catch (e) {
      console.error('search error:', e.message);
      return { status: 200, body: JSON.stringify({ items: [], nbHits: 0, hasMore: false, page }) };
    }
  }

  const animeMatch = p.match(/^\/api\/anime\/([^/]+)\/?$/);
  if (animeMatch) {
    const id = decodeURIComponent(animeMatch[1]);
    const data = await normalizeAnime(id);
    return { status: 200, body: JSON.stringify(data) };
  }

  if (p === '/api/links') {
    const raw = u.searchParams.get('data') || '';
    const cut = raw.indexOf('|');
    if (cut <= 0 || cut === raw.length - 1) {
      return { status: 400, body: JSON.stringify({ error: 'bad_data' }) };
    }

    const animeId = raw.slice(0, cut).trim();
    const episodeId = raw.slice(cut + 1).trim();
    if (!animeId || !episodeId || animeId.length > 300 || episodeId.length > 100 || /[\\\r\n]/.test(animeId + episodeId)) {
      return { status: 400, body: JSON.stringify({ error: 'bad_data' }) };
    }

    const aid = encodeURIComponent(animeId);
    const eid = encodeURIComponent(episodeId);
    // كل سيرفرات الحلقة (Pixeldrain وغيره)؛ لو الـ API القديم مفيهوش /links نرجع لـ Pixeldrain بس
    let rows = [];
    try { rows = extractPixeldrainRows(await upJson('/anime/' + aid + '/episode/' + eid + '/links')); } catch {}
    if (!rows.length) {
      const j = await upJson('/anime/' + aid + '/episode/' + eid + '/pixeldrain');
      rows = extractPixeldrainRows(j);
    }

    const links = [];
    const seen = new Set();
    for (const x of rows) {
      if (!x || typeof x !== 'object') continue;
      const qm = String(x.quality_num ?? x.quality ?? x.resolution ?? x.label ?? x.q ?? '').match(/\d{3,4}/);
      const quality = qm ? Number(qm[0]) : (Number(x.quality_num || x.quality) || 720);

      const original = normalizeVideoUrl(x.direct || x.original || x.link || x.url || x.file || x.src || '');
      if (!original) continue;

      let host = 'Pixeldrain';
      try { host = new URL(original).hostname.replace(/^www\./, ''); } catch {}
      if (isPrivateHost(host)) continue;

      const key = quality + '|' + original;
      if (seen.has(key)) continue;
      seen.add(key);

      links.push({
        quality,
        server: x.server || x.source || host,
        size: Number(x.size || x.filesize || x.fileSize || 0) || 0,
        original,
        play: '/api/anime/' + aid + '/episode/' + eid + '/stream?quality=' + encodeURIComponent(quality + 'p')
      });
    }

    links.sort((a, b) => b.quality - a.quality);
    return { status: 200, body: JSON.stringify({ links, animeId, episodeId, count: links.length }) };
  }

  return null;
}

module.exports = { sortRelated, pickSeasonEdges, matchItem, computeNormalizedJson, resolveTarget, upJson, pickPoster, resolveImgUrl };
