// Public: shows one shared list to whoever has its link, and lets them sign up once.
import { adminClient, createAccount } from './_accounts.js';

const TOKEN = /^[a-f0-9]{32}$/;

export default async function handler(req, res) {
  const admin = adminClient();
  if (!admin) return res.status(500).json({ error: 'The server keys are not set up yet.' });

  const params = new URL(req.url, 'http://localhost').searchParams;
  const token = req.method === 'POST' ? req.body?.token : params.get('token');
  if (!TOKEN.test(token || '')) return res.status(404).json({ error: 'This link is not valid.' });

  const { data: list } = await admin.from('share_lists').select('id, guest_name, created_by, claimed_at').eq('token', token).maybeSingle();
  if (!list) return res.status(404).json({ error: 'This link is no longer active.' });

  // A visitor can tick off a movie without an account.
  if (req.method === 'POST' && req.body.action === 'status') {
    const { id, status } = req.body;
    if (list.claimed_at || !['pending', 'watched'].includes(status)) return res.status(400).json({ error: 'This movie cannot be changed here.' });
    const { data: changed } = await admin.from('suggestions')
      .update({ status, watched_at: status === 'watched' ? new Date().toISOString() : null })
      .eq('id', String(id)).eq('list_id', list.id).select('id');
    if (!changed?.length) return res.status(404).json({ error: 'That movie is not in this list.' });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST') {
    if (list.claimed_at) return res.status(409).json({ error: 'An account was already created from this link.' });
    const account = await createAccount(admin, req.body);
    if (account.error) return res.status(400).json({ error: account.error });
    const { data: claimed } = await admin.rpc('claim_share_list', { list_token: token, new_user: account.id });
    if (!claimed) {
      await admin.auth.admin.deleteUser(account.id);
      return res.status(409).json({ error: 'The account could not be created. Please try again.' });
    }
    await admin.from('profiles').update({ created_by: list.created_by }).eq('id', account.id);
    return res.status(201).json({ ok: true });
  }

  if (list.claimed_at) return res.status(200).json({ claimed: true });

  // Where to watch, only for a title that is in this list.
  const watch = Number(params.get('watch'));
  const type = params.get('type') === 'tv' ? 'tv' : 'movie';
  if (watch) {
    const { data: inList } = await admin.from('suggestions').select('id').eq('list_id', list.id).eq('tmdb_id', watch).eq('media_type', type).maybeSingle();
    if (!inList || watch < 0) return res.status(404).json({ error: 'That movie is not in this list.' });
    try {
      const upstream = await fetch(`https://api.tmdb.org/3/${type}/${watch}/watch/providers`, {
        headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      return res.status(upstream.status).json(await upstream.json());
    } catch {
      return res.status(502).json({ error: 'The movie database could not be reached.' });
    }
  }

  const { data: from } = await admin.from('profiles').select('name').eq('id', list.created_by).maybeSingle();
  const { data: movies } = await admin.from('suggestions')
    .select('id, tmdb_id, media_type, title, year, genre, overview, poster_path, status, priority')
    .eq('list_id', list.id).order('created_at', { ascending: false });
  return res.status(200).json({ guestName: list.guest_name, fromName: from?.name, movies: movies || [] });
}