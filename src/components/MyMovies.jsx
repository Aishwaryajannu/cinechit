import { useState } from 'react';
import { motion } from 'motion/react';
import GenreShelves from './GenreShelves';

export default function MyMovies({ me, profiles, rows, onOpen }) {
  const [tab, setTab] = useState('pending');
  const mine = rows.filter((r) => r.suggested_to === me.id);
  const done = mine.filter((r) => r.status === 'watched').length;
  const tabs = [['pending', 'To watch', mine.length - done], ['watched', 'Completed', done]];
  const nameOf = (id) => (id === me.id ? 'you' : profiles.find((p) => p.id === id)?.name);

  return (
    <>
      <h1 className="font-display text-4xl">{me.name}'s movies</h1>
      <p className="mt-2 text-muted">{mine.length ? `${done} of ${mine.length} completed` : 'Suggestions sent to you will appear here.'}</p>
      <div className="mt-4 h-1 max-w-sm overflow-hidden rounded-full bg-line">
        <motion.div className="h-full bg-velvet" initial={false} animate={{ width: `${mine.length ? (done / mine.length) * 100 : 0}%` }} />
      </div>

      <div className="mt-8 mb-6 flex gap-6 border-b border-line">
        {tabs.map(([id, label, count]) => (
          <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`relative pb-3 ${tab === id ? 'text-ink' : 'text-muted'}`}>
            {label} ({count})
            {tab === id && <motion.span layoutId="tab-line" className="absolute inset-x-0 -bottom-px h-0.5 bg-velvet" />}
          </button>
        ))}
      </div>

      <GenreShelves
        key={tab}
        rows={mine.filter((r) => r.status === tab)}
        onOpen={onOpen}
        caption={(r) => `From ${nameOf(r.suggested_by)}`}
        emptyText={tab === 'pending' ? 'You have no movies waiting.' : 'Movies you mark as completed will appear here.'}
      />
    </>
  );
}
