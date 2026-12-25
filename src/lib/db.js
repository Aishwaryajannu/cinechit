import { createClient } from '@supabase/supabase-js';
import { demoProfiles } from './demoData';
import { toEmail } from './username';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const isDemo = !url || !key;
const supabase = isDemo ? null : createClient(url, key);

/* ---------- Demo storage (this browser only) ---------- */
const memory = {};
const listeners = new Set();
const load = (name, fallback) => {
  try { return JSON.parse(localStorage.getItem(`movie-demo2-${name}`)) || memory[name] || fallback; } catch { return memory[name] || fallback; }
};
const save = (name, value) => {
  memory[name] = value;
  try { localStorage.setItem(`movie-demo2-${name}`, JSON.stringify(value)); } catch { /* storage unavailable */ }
  listeners.forEach((fn) => fn());
};
const rowsDemo = () => load('rows', []);
const peopleDemo = () => load('people', demoProfiles);
const listsDemo = () => load('lists', []);
const newToken = () => crypto.randomUUID().replaceAll('-', '');

const check = ({ data, error }) => {
  if (error) throw new Error(error.code === '23505' ? 'This is already in that list.' : error.message);
  return data;
};

async function request(path, options) {
  const res = await fetch(path, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try again.');
  return body;
}
const post = (path, body, headers = {}) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

/* ---------- Sign-in ---------- */
export async function currentUserId() {
  if (isDemo) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}
export async function signIn(login, password) {
  // Accounts created earlier with only a username still work.
  const email = login.includes('@') ? login.trim() : toEmail(login);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.code === 'invalid_credentials' ? 'The email or password is not correct.' : error.message);
  return data.user.id;
}
export const signOut = () => (isDemo ? Promise.resolve() : supabase.auth.signOut());
export async function accessToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

/* ---------- Members ---------- */
export async function listProfiles() {
  if (isDemo) return peopleDemo();
  return check(await supabase.from('profiles').select('id, name, created_by, is_admin').order('created_at'));
}

const addDemoPerson = (name, creatorId) => {
  const person = { id: crypto.randomUUID(), name: name.trim(), created_by: creatorId };
  save('people', [...peopleDemo(), person]);
  return person;
};

export async function createUser(account, creatorId) {
  if (isDemo) return addDemoPerson(account.username, creatorId);
  return post('/api/create-user', account, { Authorization: `Bearer ${await accessToken()}` });
}

/* ---------- Suggestions ---------- */
export async function listSuggestions() {
  if (isDemo) return rowsDemo();
  return check(await supabase.from('suggestions').select('*').order('created_at', { ascending: false }));
}

/** receiver is { suggested_to: memberId } or { list_id: sharedListId } */
export async function addSuggestion(movie, fromId, receiver) {
  const row = { ...movie, suggested_by: fromId, ...receiver };
  if (!isDemo) return check(await supabase.from('suggestions').insert(row));
  const [[column, value]] = Object.entries(receiver);
  if (rowsDemo().some((r) => r[column] === value && r.tmdb_id === movie.tmdb_id && (r.media_type || 'movie') === movie.media_type)) throw new Error('This is already in that list.');
  save('rows', [{ ...row, id: crypto.randomUUID(), status: 'pending', created_at: new Date().toISOString() }, ...rowsDemo()]);
}

export async function setStatus(id, status) {
  const patch = { status, watched_at: status === 'watched' ? new Date().toISOString() : null };
  if (!isDemo) return check(await supabase.from('suggestions').update(patch).eq('id', id));
  save('rows', rowsDemo().map((r) => (r.id === id ? { ...r, ...patch } : r)));
}

export async function setPriority(id, priority) {
  if (!isDemo) return check(await supabase.rpc('set_priority', { suggestion_id: id, new_priority: priority }));
  save('rows', rowsDemo().map((r) => (r.id === id ? { ...r, priority } : r)));
}

export async function removeSuggestion(id) {
  if (!isDemo) return check(await supabase.from('suggestions').delete().eq('id', id));
  save('rows', rowsDemo().filter((r) => r.id !== id));
}

/* ---------- Shared lists ---------- */
export async function listShareLists() {
  if (isDemo) return listsDemo();
  return check(await supabase.from('share_lists').select('id, token, guest_name, created_by, claimed_at').order('created_at', { ascending: false }));
}

export async function createShareList(guestName, creatorId) {
  const row = { guest_name: guestName.trim(), created_by: creatorId };
  if (!isDemo) return check(await supabase.from('share_lists').insert(row));
  save('lists', [{ ...row, id: crypto.randomUUID(), token: newToken(), claimed_at: null }, ...listsDemo()]);
}

export async function deleteShareList(id) {
  if (!isDemo) return check(await supabase.from('share_lists').delete().eq('id', id));
  save('lists', listsDemo().filter((l) => l.id !== id));
  save('rows', rowsDemo().filter((r) => r.list_id !== id));
}

export const shareUrl = (token) => `${window.location.href.split(/[?#]/)[0]}?share=${token}`;

/** What a visitor without an account sees. */
export async function getShared(token) {
  if (!isDemo) return request(`/api/share?token=${encodeURIComponent(token)}`);
  const list = listsDemo().find((l) => l.token === token);
  if (!list) throw new Error('This link is no longer active.');
  if (list.claimed_at) return { claimed: true };
  return {
    guestName: list.guest_name,
    fromName: peopleDemo().find((p) => p.id === list.created_by)?.name,
    movies: rowsDemo().filter((r) => r.list_id === list.id).map(({ suggested_by, list_id, ...movie }) => movie),
  };
}

export const sharedProviders = (token, tmdbId, type = 'movie') => request(`/api/share?token=${encodeURIComponent(token)}&watch=${tmdbId}&type=${type}`);

export async function setSharedStatus(token, id, status) {
  if (isDemo) return setStatus(id, status);
  return post('/api/share', { token, action: 'status', id, status });
}

/** Creates the visitor's account, moves the list into it and signs them in. */
export async function signUpFromShare(token, account) {
  if (!isDemo) {
    await post('/api/share', { token, ...account });
    return signIn(account.email || account.username, account.password);
  }
  const list = listsDemo().find((l) => l.token === token);
  const person = addDemoPerson(account.username, list.created_by);
  save('rows', rowsDemo().map(({ list_id, ...r }) => (list_id === list.id ? { ...r, suggested_to: person.id } : { ...r, list_id })));
  save('lists', listsDemo().map((l) => (l.id === list.id ? { ...l, claimed_at: new Date().toISOString() } : l)));
  return person.id;
}

/** Preview mode only: mimics the database rules, so each person sees what they really would. */
export function demoScope(userId, profiles, rows, lists) {
  const me = profiles.find((p) => p.id === userId);
  if (!me || me.is_admin) return [profiles, rows, lists];
  const mine = rows.filter((r) => r.suggested_by === userId || r.suggested_to === userId);
  const circle = new Set([userId, me.created_by, ...mine.flatMap((r) => [r.suggested_by, r.suggested_to])]);
  return [
    profiles.filter((p) => circle.has(p.id) || p.created_by === userId),
    mine,
    lists.filter((l) => l.created_by === userId),
  ];
}

/** Calls onChange whenever the lists change, including changes made on other devices. */
export function subscribe(onChange) {
  window.addEventListener('focus', onChange);
  let stop;
  if (isDemo) {
    listeners.add(onChange);
    stop = () => listeners.delete(onChange);
  } else {
    const channel = supabase
      .channel('suggestions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'suggestions' }, onChange)
      .subscribe();
    stop = () => supabase.removeChannel(channel);
  }
  return () => { window.removeEventListener('focus', onChange); stop(); };
}
