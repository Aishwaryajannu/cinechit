import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { addSuggestion, createShareList, deleteShareList, shareUrl } from '../lib/db';
import Search from './Search';
import GenreShelves from './GenreShelves';

const button = 'rounded-md bg-velvet px-4 py-2.5 text-sm text-white transition-colors hover:bg-velvet-dark disabled:opacity-60';

/** Make a list for someone without an account, add movies and share its link. */
export default function SharedLists({ me, lists, rows, run, onOpen }) {
  const [name, setName] = useState('');
  const [openList, setOpenList] = useState(null);
  const mine = lists.filter((l) => l.created_by === me.id && !l.claimed_at);
  const current = mine.find((l) => l.id === openList) || mine[0];
  const movies = rows.filter((r) => current && r.list_id === current.id);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(() => createShareList(name, me.id), `List created for ${name.trim()}. Now add movies.`)) {
      setName('');
      setOpenList(null);
    }
  };

  const copy = () => run(() => navigator.clipboard.writeText(shareUrl(current.token)), 'Link copied.');

  return (
    <div className="max-w-3xl">
      <p className="text-muted">The person opens your link and sees your picks without signing up.</p>
      <form onSubmit={create} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block w-full text-sm sm:w-72">Person's name
          <input className="field mt-1" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className={button}>Create list</button>
      </form>

      {mine.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {mine.map((l) => (
            <button key={l.id} onClick={() => setOpenList(l.id)} aria-pressed={l.id === current.id} className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${l.id === current.id ? 'border-velvet bg-velvet text-white' : 'border-line bg-white hover:border-muted'}`}>
              {l.guest_name}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {current && (
          <motion.section key={current.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 space-y-5">
            <Search onPick={(movie) => run(() => addSuggestion(movie, me.id, { list_id: current.id }), `Added to ${current.guest_name}'s list.`)} />
            <div className="rounded-lg border border-line bg-white p-4">
              <label className="block text-sm">Link to send
                <input className="field mt-1 text-sm" readOnly value={shareUrl(current.token)} onFocus={(e) => e.target.select()} />
              </label>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <button onClick={copy} disabled={!movies.length} className={button}>Copy link</button>
                {movies.length > 0 && <a href={shareUrl(current.token)} target="_blank" rel="noopener noreferrer" className="text-sm text-velvet hover:underline">See what they will see</a>}
                <button
                  onClick={() => window.confirm(`Delete ${current.guest_name}'s list? The link will stop working.`) && run(() => deleteShareList(current.id), 'List deleted.')}
                  className="ml-auto text-sm text-muted hover:text-velvet"
                >
                  Delete list
                </button>
              </div>
            </div>
            <GenreShelves rows={movies} onOpen={onOpen} emptyText="Add a few titles above, then copy the link." />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
