import { AnimatePresence, motion } from 'motion/react';
import Poster from './Poster';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-4';

/** Movies with a watch order come first, then one row per genre. */
export default function GenreShelves({ rows, onOpen, emptyText, caption }) {
  if (!rows.length) {
    return <p className="rounded-lg border border-dashed border-line px-5 py-10 text-center text-muted">{emptyText}</p>;
  }
  const ordered = rows.filter((r) => r.priority && r.status !== 'watched').sort((a, b) => a.priority - b.priority);
  const rest = rows.filter((r) => !ordered.includes(r));
  const byGenre = rest.reduce((acc, r) => ({ ...acc, [r.genre]: [...(acc[r.genre] || []), r] }), {});
  const sections = [
    ...(ordered.length ? [['Watch in this order', ordered]] : []),
    ...Object.keys(byGenre).sort().map((genre) => [genre, byGenre[genre]]),
  ];

  return (
    <div className="space-y-8">
      {sections.map(([title, movies]) => (
        <motion.section layout key={title}>
          <h3 className="mb-3 border-b border-line pb-2 font-display text-xl">{title}</h3>
          <ul className={GRID}>
            <AnimatePresence mode="popLayout">
              {movies.map((movie) => (
                <motion.li
                  layout key={movie.id}
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                >
                  <button onClick={() => onOpen(movie.id)} className="group block w-full text-left">
                    <motion.div className="relative" whileHover={{ y: -5 }} whileTap={{ scale: 0.97 }}>
                      <Poster movie={movie} className="w-full rounded-md shadow-sm transition-shadow group-hover:shadow-xl" />
                      {movie.priority && movie.status !== 'watched' && (
                        <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-velvet text-sm font-medium text-white ring-2 ring-white">{movie.priority}</span>
                      )}
                    </motion.div>
                    <span className="mt-2 block text-sm font-medium leading-snug">{movie.title}</span>
                    <span className="block text-xs text-muted">{[movie.media_type === 'tv' && 'Series', movie.year, ordered.includes(movie) && movie.genre, movie.status === 'watched' && 'Watched'].filter(Boolean).join(', ')}</span>
                    {caption && <span className="mt-1 block text-xs text-velvet">{caption(movie)}</span>}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </motion.section>
      ))}
    </div>
  );
}
