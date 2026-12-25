import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { removeSuggestion, setPriority, setStatus } from '../lib/db';
import { image, watchProviders } from '../lib/tmdb';
import { providerUrl } from '../lib/providers';
import Poster from './Poster';
import PrioritySelect from './PrioritySelect';

export default function MovieDialog({ movie, me, profiles = [], lists = [], run, onClose, loadProviders = watchProviders, onToggle }) {
  const [watch, setWatch] = useState(null);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const watched = movie.status === 'watched';
  const nameOf = (id) => (id === me?.id ? 'you' : profiles.find((p) => p.id === id)?.name);
  const receiver = movie.list_id ? `${lists.find((l) => l.id === movie.list_id)?.guest_name} (guest)` : nameOf(movie.suggested_to);

  useEffect(() => {
    let live = true;
    loadProviders(movie.tmdb_id, movie.media_type || 'movie').then((w) => live && setWatch(w)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [movie.tmdb_id]);

  useEffect(() => {
    const el = dialog.current;
    if (!el.open) el.showModal();
  }, []);

  return (
    <motion.dialog
      ref={dialog} aria-labelledby="movie-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === dialog.current && onClose()}
      initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      className="m-auto max-h-[90dvh] w-[min(40rem,calc(100%-1.5rem))] overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-4 sm:p-6">
        <div className="flex gap-3 sm:gap-5">
          <Poster movie={movie} className="w-24 shrink-0 self-start rounded-md sm:w-36" />
          <div className="min-w-0">
            <h2 id="movie-title" className="font-display text-2xl leading-tight sm:text-3xl">{movie.title}</h2>
            <p className="mt-1 text-sm text-muted">{[movie.media_type === 'tv' && 'Series', movie.year, movie.genre].filter(Boolean).join(', ')}</p>
            {me && <p className="text-sm text-muted">Suggested by {nameOf(movie.suggested_by)} to {receiver}</p>}
            <p className="mt-3 text-sm leading-relaxed">{movie.overview}</p>
          </div>
        </div>

        {me && me.id === movie.suggested_by ? (
          <div className="mt-5">
            <PrioritySelect value={movie.priority} onChange={(value) => run(() => setPriority(movie.id, value), 'Watch order saved.')} />
          </div>
        ) : movie.priority && <p className="mt-5 text-sm font-medium text-velvet">Watch order: {movie.priority}</p>}

        <h3 className="mt-6 mb-3 font-display text-xl">Where to watch</h3>
        {error && <p className="text-sm text-velvet">{error}</p>}
        {!watch && !error && <p className="text-sm text-muted">Checking streaming services.</p>}
        {watch && !watch.providers.length && <p className="text-sm text-muted">No streaming service is listed for this title in your country.</p>}
        {watch?.sample && <p className="mb-2 text-xs text-muted">Sample services shown in preview mode.</p>}
        <ul className="grid gap-2 sm:grid-cols-2">
          {watch?.providers.map((p, i) => (
            <motion.li key={p.provider_name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <a
                href={providerUrl(p.provider_name, movie.title)} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg border border-line p-2.5 transition-colors hover:border-velvet hover:bg-paper"
              >
                {p.logo_path && <img src={image(p.logo_path, 'w92')} alt="" className="size-9 rounded-md" />}
                <span>
                  <span className="block text-sm font-medium">{p.provider_name}</span>
                  <span className="block text-xs text-muted">{p.label || 'Open'}</span>
                </span>
              </a>
            </motion.li>
          ))}
        </ul>
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 sm:px-6 sm:py-4">
        <button onClick={onClose} className="text-sm text-muted hover:text-ink">Close</button>
        {onToggle && (
          <button onClick={onToggle} className="rounded-md bg-velvet px-4 py-2 text-sm text-white transition-colors hover:bg-velvet-dark">
            {watched ? 'Move back to To watch' : 'Mark as watched'}
          </button>
        )}
        {me && me.id === movie.suggested_to && (
          <button
            onClick={async () => {
              const ok = await run(() => setStatus(movie.id, watched ? 'pending' : 'watched'), watched ? 'Moved back to your list.' : 'Marked as watched.');
              if (ok) onClose();
            }}
            className="rounded-md bg-velvet px-4 py-2 text-sm text-white transition-colors hover:bg-velvet-dark"
          >
            {watched ? 'Move back to To watch' : 'Mark as watched'}
          </button>
        )}
        {me && me.id === movie.suggested_by && (
          <button
            onClick={async () => {
              const ok = await run(() => removeSuggestion(movie.id), 'Removed from the list.');
              if (ok) onClose();
            }}
            className="rounded-md border border-velvet px-4 py-2 text-sm text-velvet transition-colors hover:bg-velvet hover:text-white"
          >
            Remove from list
          </button>
        )}
      </div>
    </motion.dialog>
  );
}
