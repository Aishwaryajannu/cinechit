import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createUser, isDemo } from '../lib/db';
import AccountFields, { emptyAccount } from './AccountFields';
import SharedLists from './SharedLists';

const OPTIONS = [['account', 'Create an account'], ['link', 'Share by link']];

export default function People({ me, profiles, lists, rows, run, onOpen }) {
  const [option, setOption] = useState('account');
  const [form, setForm] = useState(emptyAccount);
  const [busy, setBusy] = useState(false);
  const nameOf = (id) => (id === me.id ? 'you' : profiles.find((p) => p.id === id)?.name);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await run(() => createUser(form, me.id), `${form.username} has been added.`)) setForm(emptyAccount);
    setBusy(false);
  };

  return (
    <>
      <h1 className="font-display text-4xl">Invite someone</h1>
      <div className="mt-6 mb-8 inline-flex rounded-lg border border-line bg-white p-1">
        {OPTIONS.map(([id, label]) => (
          <button key={id} onClick={() => setOption(id)} aria-pressed={option === id} className={`relative rounded-md px-4 py-2 text-sm transition-colors ${option === id ? 'text-white' : 'text-muted'}`}>
            {option === id && <motion.span layoutId="invite-option" className="absolute inset-0 rounded-md bg-velvet" />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      {option === 'link' ? (
        <SharedLists me={me} lists={lists} rows={rows} run={run} onOpen={onOpen} />
      ) : (
        <div className="grid gap-12 md:grid-cols-2">
          <form onSubmit={add} className="max-w-sm space-y-4">
            <AccountFields value={form} onChange={setForm} />
            <button disabled={busy} className="rounded-md bg-velvet px-4 py-3 text-white transition-colors hover:bg-velvet-dark disabled:opacity-60">
              {busy ? 'Creating account' : 'Create account'}
            </button>
            {isDemo && <p className="text-xs text-muted">Preview mode: the person is added in this browser only, with no real account.</p>}
          </form>
          <section>
            <h2 className="font-display text-2xl">{me.is_admin ? 'Members' : 'Your people'} ({profiles.length})</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              <AnimatePresence initial={false}>
                {profiles.map((p) => (
                  <motion.li key={p.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between gap-3 py-3">
                    <span className="font-medium">{p.name}{p.id === me.id && ' (you)'}</span>
                    <span className="text-sm text-muted">{p.created_by ? `Added by ${nameOf(p.created_by) || 'someone else'}` : ''}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
