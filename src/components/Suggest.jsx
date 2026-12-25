import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { addSuggestion, shareUrl } from '../lib/db';
import Search from './Search';
import PrioritySelect from './PrioritySelect';
import Poster from './Poster';
import GenreShelves from './GenreShelves';

export default function Suggest({ me, profiles, lists, rows, run, onOpen }) {
  // People with accounts, then your guests (share links that nobody has signed up from yet).
  const guests = lists.filter((l) => l.created_by === me.id && !l.claimed_at)
    .map((l) => ({ id: l.id, name: l.guest_name, token: l.token, guest: true }));
  const people = [...profiles, ...guests];
  const [toId, setToId] = useState(() => (people.find((p) => p.id !== me.id) || me).id);
  const [movie, setMovie] = useState(null);
  const [busy, setBusy] = useState(false);
  const [priority, setPriority] = useState(null);
  const to = people.find((p) => p.id === toId) || me;
  const label = (p) => (p.id === me.id ? 'Myself' : p.name);
  const listName = to.id === me.id ? 'your' : `${to.name}'s`;
  // The admin receives every row, so keep only what belongs on this screen.
  const listFor = (p) => rows.filter((r) => (p.guest
    ? r.list_id === p.id
    : r.suggested_to === p.id && (p.id === me.id || r.suggested_by === me.id)));
  const link = to.guest ? shareUrl(to.token) : '';
  const copy = () => run(() => navigator.clipboard.writeText(link), 'Link copied.');

  const add = async () => {
    setBusy(true);
    const ok = await run(() => addSuggestion(priority ? { ...movie, priority } : movie, me.id, to.guest ? { list_id: to.id } : { suggested_to: to.id }), `Added to ${listName} list.`);
    if (ok) { setMovie(null); setPriority(null); }
    setBusy(false);
  };

  return (
    <>
      <h1 className="font-display text-4xl">Suggest a movie or series</h1>
      <div className="mt-6 max-w-2xl space-y-5">
        <Search onPick={(picked) => { setMovie(picked); setPriority(null); }} />
        <AnimatePresence mode="wait">
          {movie && (
            <motion.div
              key={movie.tmdb_id}
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex gap-3 rounded-lg border border-line bg-white p-3 sm:gap-4 sm:p-4">
                <Poster movie={movie} className="w-24 shrink-0 self-start rounded-md" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl leading-tight">{movie.title}</h2>
                  <p className="text-sm text-muted">{[movie.media_type === 'tv' ? 'Series' : 'Movie', movie.year, movie.genre].filter(Boolean).join(', ')}</p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed">{movie.overview}</p>
                  <div className="mt-4"><PrioritySelect value={priority} onChange={setPriority} /></div>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button onClick={add} disabled={busy} className="rounded-md bg-velvet px-4 py-2 text-sm text-white transition-colors hover:bg-velvet-dark disabled:opacity-60">
                      Add to {listName} list
                    </button>
                    <button onClick={() => setMovie(null)} className="px-2 text-sm text-muted hover:text-ink">Cancel</button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <h2 className="mt-12 font-display text-2xl">Send to</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {people.map((p) => {
          const list = listFor(p);
          const done = list.filter((r) => r.status === 'watched').length;
          const selected = p.id === to.id;
          return (
            <button key={p.id} onClick={() => setToId(p.id)} aria-pressed={selected} className="relative rounded-lg border border-line bg-white p-4 text-left transition-colors hover:border-muted">
              {selected && <motion.span layoutId="selected-box" className="absolute -inset-px rounded-lg border-2 border-velvet" />}
              <span className="block font-medium">{label(p)}{p.guest && <span className="font-normal text-muted"> (guest)</span>}</span>
              <span className="text-sm text-muted">{list.length - done} to watch, {done} Watched</span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-10 mb-5 font-display text-2xl">{to.id === me.id ? 'Your list' : `${to.name}'s list`}</h2>
      {to.guest && (
        <div className="mb-6 max-w-2xl rounded-lg border border-line bg-white p-4">
          <label className="block text-sm">{to.name}'s link, the same one every time
            <input className="field mt-1 text-sm" readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button onClick={copy} className="rounded-md bg-velvet px-4 py-2.5 text-sm text-white transition-colors hover:bg-velvet-dark">Copy link</button>
            <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm text-velvet hover:underline">Open link</a>
          </div>
        </div>
      )}
      <GenreShelves
        rows={listFor(to)}
        onOpen={onOpen}
        caption={(r) => `From ${r.suggested_by === me.id ? 'you' : profiles.find((p) => p.id === r.suggested_by)?.name}`}
        emptyText="Nothing here yet. Search above to start this list."
      />
    </>
  );
}
