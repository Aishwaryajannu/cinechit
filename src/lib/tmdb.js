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

const genreMaps = {};
async function genres(type) {
  if (!genreMaps[type]) {
    const data = await get(`/genre/${type}/list`, { language: 'en' });
    genreMaps[type] = Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  }
  return genreMaps[type];
}

const languageName = (code) => {
  try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code); } catch { return ''; }
};

/** A title that the database does not list. The negative id comes from the name, so repeats are caught. */
export function manualMovie(name, media_type = 'movie') {
  const title = name.trim();
  let hash = 0;
  for (const ch of title.toLowerCase()) hash = (Math.imul(hash, 31) + ch.codePointAt(0)) | 0;
  return { tmdb_id: -(Math.abs(hash % 2147483646) + 1), media_type, title, year: '', genre: 'Other', overview: '', poster_path: null };
}

export async function searchMovies(query, signal) {
  if (isDemo) {
    const q = query.toLowerCase();
    return demoMovies.filter((movie) => movie.title.toLowerCase().includes(q));
  }
  const [movieGenres, tvGenres] = await Promise.all([genres('movie'), genres('tv')]);
  // One search covers movies and series. People in the results are left out.
  const data = await get('/search/multi', { query, include_adult: 'false' }, signal);
  return data.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv').map((r) => {
    const tv = r.media_type === 'tv';
    const title = tv ? r.name : r.title;
    const original = tv ? r.original_name : r.original_title;
    return {
      tmdb_id: r.id,
      media_type: r.media_type,
      title,
      year: ((tv ? r.first_air_date : r.release_date) || '').slice(0, 4),
      genre: (tv ? tvGenres : movieGenres)[r.genre_ids?.[0]] || 'Other',
      overview: r.overview || '',
      poster_path: r.poster_path,
      language: languageName(r.original_language),
      original_title: original !== title ? original : '',
    };
  });
}

export async function watchProviders(tmdbId, type = 'movie') {
  if (tmdbId < 0) return { link: null, providers: [] };
  if (isDemo) {
    return { link: null, providers: [{ provider_name: 'Netflix' }, { provider_name: 'Amazon Prime Video' }], sample: true };
  }
  return readProviders(await get(`/${type}/${tmdbId}/watch/providers`));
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
