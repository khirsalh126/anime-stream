// عنوان السيرفر (نفس موقع الويب). غيّره من EXPO_PUBLIC_API_URL
export const BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://anime-stream-production-db7b59a6.up.railway.app').replace(/\/+$/, '');

export type Item = { id: string; title: string; poster: string; malScore?: number | null; kind?: string };
export type Episode = { id: string; number: string | number; title?: string };
export type Anime = Item & { posterLarge: string; year: string; state: string; episodeCount: number; tags: string[]; plot: string; episodes: Episode[] };
export type VideoLink = { quality: number; server: string; play: string; original: string };

async function get<T>(path: string): Promise<T> {
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export async function latest(page = 0): Promise<Item[]> {
  const j: any = await get('/api/latest?limit=30&page=' + page);
  return (j.results || []).map((r: any) => ({
    id: String(r.data?.anime_id || r.id),
    title: String(r.name || r.id),
    poster: r.data?.poster_uri || r.data?.poster_url_aniList || r.data?.thumb_uri || '',
  }));
}
export async function search(q: string): Promise<Item[]> {
  const j: any = await get('/api/search?q=' + encodeURIComponent(q));
  return j.items || [];
}
export const anime = (id: string) => get<Anime>('/api/anime/' + encodeURIComponent(id));
export async function links(animeId: string, epId: string): Promise<VideoLink[]> {
  const j: any = await get('/api/links?data=' + encodeURIComponent(animeId + '|' + epId));
  return (j.links || []).map((l: any) => ({ ...l, play: BASE + l.play }));
}
