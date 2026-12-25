import { useState } from 'react';
import { motion } from 'motion/react';

/** Everything on the site, for the administrator only. */
export default function Admin({ me, profiles, lists, rows, onOpen }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [text, setText] = useState('');

  const person = (id) => profiles.find((p) => p.id === id)?.name ?? 'Removed';
  const guests = lists.filter((l) => !l.claimed_at).map((l) => ({ id: l.id, name: `${l.guest_name} (guest)` }));
  const receiverId = (r) => r.suggested_to || r.list_id;
  const receiver = (r) => (r.list_id ? guests.find((g) => g.id === r.list_id)?.name : person(r.suggested_to));
  const shown = rows.filter((r) => (!from || r.suggested_by === from) && (!to || receiverId(r) === to)
    && (!status || r.status === status) && r.title.toLowerCase().includes(text.trim().toLowerCase()));

  const totals = [
    ['Members', profiles.length],
    ['Guests', guests.length],
    ['Suggestions', rows.length],
    ['Watched', rows.filter((r) => r.status === 'watched').length],
  ];

  const select = (label, value, onChange, options) => (
    <label className="text-sm">{label}
      <select className="field mt-1" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <h1 className="font-display text-3xl sm:text-4xl">Admin</h1>
      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals.map(([label, count]) => (
          <div key={label} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-display text-3xl">{count}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 font-display text-2xl">Who suggested what</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {select('From', from, setFrom, profiles)}
        {select('To', to, setTo, [...profiles, ...guests])}
        {select('Status', status, setStatus, [{ id: 'pending', name: 'To watch' }, { id: 'watched', name: 'Watched' }])}
        <label className="text-sm">Title<input className="field mt-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search titles" /></label>
      </div>

      {/* Stacked cards on phones, columns from tablets up. */}
      <div className="mt-4 overflow-hidden rounded-lg border border-line bg-white">
        <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 border-b border-line px-4 py-2 text-sm text-muted md:grid">
          <span>Title</span><span>From</span><span>To</span><span>Status</span><span>Date</span>
        </div>
        {!shown.length && <p className="px-4 py-8 text-center text-muted">No suggestions match.</p>}
        {shown.map((r) => (
          <motion.button layout key={r.id} onClick={() => onOpen(r.id)} className="grid w-full grid-cols-2 gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-left text-sm last:border-b-0 hover:bg-paper md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
            <span className="col-span-2 font-medium md:col-span-1">{r.title}{r.media_type === 'tv' && <span className="font-normal text-muted">, series</span>}{r.priority && <span className="font-normal text-muted">, order {r.priority}</span>}</span>
            <span><span className="text-muted md:hidden">From </span>{person(r.suggested_by)}</span>
            <span><span className="text-muted md:hidden">To </span>{receiver(r)}</span>
            <span>{r.status === 'watched' ? 'Watched' : 'To watch'}</span>
            <span className="text-muted">{r.created_at ? new Date(r.created_at).toLocaleDateString() : ''}</span>
          </motion.button>
        ))}
      </div>

      <h2 className="mt-10 font-display text-2xl">Members</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((p) => {
          const got = rows.filter((r) => r.suggested_to === p.id);
          return (
            <li key={p.id} className="rounded-lg border border-line bg-white p-4">
              <p className="font-medium">{p.name}{p.id === me.id && ' (you)'}</p>
              <p className="text-sm text-muted">{p.created_by ? `Added by ${person(p.created_by)}` : 'First member'}</p>
              <p className="mt-2 text-sm">Sent {rows.filter((r) => r.suggested_by === p.id).length}, received {got.length}, watched {got.filter((r) => r.status === 'watched').length}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
