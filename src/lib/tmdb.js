import { demoMovies } from './demoData';
import { accessToken, isDemo } from './db';

export const REGION = import.meta.env.VITE_REGION || 'IN';

// Requests go through this site's own server (api/tmdb.js).
async function get(path, params = {}, signal) {
  const query = new URLSearchParams({ path, ...params });
  const res = await fetch(`/api/tmdb?${query}`, { headers: { Authorization: `Bearer ${await accessToken()}` }, signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || body.status_message || 'Movie search failed. Please try again.');
  return body;
}

let genreMap;
async function genres() {
  if (!genreMap) {
    const data = await get('/genre/movie/list', { language: 'en' });
    genreMap = Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  }
  return genreMap;
}

const languageName = (code) => {
  try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code); } catch { return ''; }
};

/** A movie that the database does not list. The negative id comes from the name, so repeats are caught. */
export function manualMovie(name) {
  const title = name.trim();
  let hash = 0;
  for (const ch of title.toLowerCase()) hash = (Math.imul(hash, 31) + ch.codePointAt(0)) | 0;
  return { tmdb_id: -(Math.abs(hash % 2147483646) + 1), title, year: '', genre: 'Other', overview: '', poster_path: null };
}

export async function searchMovies(query, signal) {
  if (isDemo) {
    const q = query.toLowerCase();
    return demoMovies.filter((movie) => movie.title.toLowerCase().includes(q));
  }
  const names = await genres();
  const data = await get('/search/movie', { query, include_adult: 'false' }, signal);
  return data.results.map((r) => ({
    tmdb_id: r.id,
    title: r.title,
    year: (r.release_date || '').slice(0, 4),
    genre: names[r.genre_ids?.[0]] || 'Other',
    overview: r.overview || '',
    poster_path: r.poster_path,
    language: languageName(r.original_language),
    original_title: r.original_title !== r.title ? r.original_title : '',
  }));
}

export async function watchProviders(tmdbId) {
  if (tmdbId < 0) return { link: null, providers: [] };
  if (isDemo) {
    return { link: null, providers: [{ provider_name: 'Netflix' }, { provider_name: 'Amazon Prime Video' }], sample: true };
  }
  return readProviders(await get(`/movie/${tmdbId}/watch/providers`));
}

/** Turns TMDB's answer into the list shown under "Where to watch". */
export function readProviders(data) {
  const region = data.results?.[REGION];
  const groups = [['flatrate', 'Subscription'], ['free', 'Free'], ['ads', 'Free with ads'], ['rent', 'Rent'], ['buy', 'Buy']];
  const seen = new Map();
  for (const [key, label] of groups) {
    for (const p of region?.[key] || []) {
      if (!seen.has(p.provider_name)) seen.set(p.provider_name, { ...p, label });
    }
  }
  return { link: region?.link || null, providers: [...seen.values()] };
}

export const image = (path, size = 'w342') => (path ? `/tmdb-img/${size}${path}` : null);
