// Fetches movie data on the server, so visitors never contact TMDB's API directly
// (some internet providers block it) and the token stays private.
import { createClient } from '@supabase/supabase-js';

const ALLOWED = [/^\/search\/multi$/, /^\/genre\/(movie|tv)\/list$/, /^\/(movie|tv)\/\d+\/watch\/providers$/];

export default async function handler(req, res) {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, TMDB_TOKEN: token } = process.env;
  if (!url || !key || !token) return res.status(500).json({ error: 'The server keys are not set up yet.' });

  // Only signed-in members may use the search.
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const session = (req.headers.authorization || '').replace(/^Bearer /, '');
  const { data } = await supabase.auth.getUser(session);
  if (!data?.user) return res.status(401).json({ error: 'Please sign in again.' });

  const params = new URL(req.url, 'http://localhost').searchParams;
  const path = params.get('path') || '';
  if (!ALLOWED.some((rule) => rule.test(path))) return res.status(400).json({ error: 'Unknown request.' });
  params.delete('path');

  try {
    // api.tmdb.org is TMDB's second address for the same service.
    const upstream = await fetch(`https://api.tmdb.org/3${path}?${params}`, {
      headers: { Authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    return res.status(upstream.status).json(await upstream.json());
  } catch {
    return res.status(502).json({ error: 'The movie database could not be reached. Please try again.' });
  }
}