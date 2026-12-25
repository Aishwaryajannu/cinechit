import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { manualMovie, searchMovies } from '../lib/tmdb';
import Poster from './Poster';

/** Type-ahead search for movies and series. Calls onPick with the chosen one. */
export default function Search({ onPick }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setStatus('idle'); return undefined; }
    const controller = new AbortController();
    setStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const found = await searchMovies(q, controller.signal);
        if (controller.signal.aborted) return;
        setResults(found); setActive(0); setStatus('done');
      } catch (e) {
        if (!controller.signal.aborted) { setResults([]); setStatus(e.message); }
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  // Only the fields the database stores are passed on.
  const pick = ({ language, original_title, ...movie }) => { onPick(movie); setQuery(''); };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setQuery('');
    if (!results.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length); }
    if (e.key === 'Enter') { e.preventDefault(); pick(results[active]); }
  };

  return (
    <div className="relative">
      <label htmlFor="search" className="mb-1 block text-sm">Movie or series name</label>
      <input
        id="search" className="field text-lg" value={query} autoComplete="off" placeholder="Start typing a title"
        onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown}
        role="combobox" aria-expanded={results.length > 0} aria-controls="search-results"
        aria-activedescendant={results[active] ? `result-${results[active].media_type}-${results[active].tmdb_id}` : undefined}
      />
      <AnimatePresence>
        {query.trim().length >= 2 && (
          <motion.ul
            id="search-results" role="listbox"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="absolute z-20 mt-2 max-h-96 w-full overflow-auto rounded-lg border border-line bg-white shadow-xl"
          >
            {status === 'loading' && !results.length && <li className="p-4 text-sm text-muted">Searching.</li>}
            {status === 'done' && !results.length && <li className="p-4 text-sm text-muted">Nothing found with that name. Check the spelling.</li>}
            {!['idle', 'loading', 'done'].includes(status) && <li className="p-4 text-sm text-velvet">{status}</li>}
            {results.map((movie, i) => (
              <li
                key={`${movie.media_type}-${movie.tmdb_id}`} id={`result-${movie.media_type}-${movie.tmdb_id}`} role="option" aria-selected={i === active}
                onMouseEnter={() => setActive(i)} onClick={() => pick(movie)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors ${i === active ? 'bg-paper' : ''}`}
              >
                <Poster movie={movie} className="w-10 shrink-0 rounded [&>span]:hidden" />
                <span>
                  <span className="block font-medium">{movie.title}</span>
                  <span className="text-sm text-muted">{[movie.media_type === 'tv' ? 'Series' : 'Movie', movie.original_title, movie.year, movie.language, movie.genre].filter(Boolean).join(', ')}</span>
                </span>
              </li>
            ))}
            {(status === 'done' || status !== 'idle' && status !== 'loading') && (
              <li className="border-t border-line">
                {[['movie', 'movie'], ['tv', 'series']].map(([type, word]) => (
                  <button key={type} type="button" onClick={() => pick(manualMovie(query, type))} className="block w-full px-3 py-3 text-left text-sm text-velvet hover:bg-paper">
                    Not listed? Add "{query.trim()}" as a {word}
                  </button>
                ))}
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
