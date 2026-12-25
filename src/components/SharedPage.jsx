import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getShared, isDemo, setSharedStatus, sharedProviders, signUpFromShare } from '../lib/db';
import { readProviders, watchProviders } from '../lib/tmdb';
import { Brand } from '../brand';
import AccountFields, { emptyAccount } from './AccountFields';
import GenreShelves from './GenreShelves';
import MovieDialog from './MovieDialog';

const home = () => window.location.href.split(/[?#]/)[0];

/** The page behind a shared link. No account is needed to look. */
export default function SharedPage({ token }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [joining, setJoining] = useState(false);
  const [form, setForm] = useState(emptyAccount);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getShared(token).then(setList).catch((e) => setError(e.message));
  }, [token]);

  const join = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const id = await signUpFromShare(token, form);
      window.location.assign(isDemo ? `${home()}?as=${id}` : home());
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
    }
  };

  const toggle = async () => {
    const status = open.status === 'watched' ? 'pending' : 'watched';
    try {
      await setSharedStatus(token, open.id, status);
      setList(await getShared(token));
      setOpenId(null);
    } catch (e) {
      setError(e.message);
    }
  };

  const open = list?.movies?.find((m) => m.id === openId);
  const load = async (tmdbId, type) => (isDemo || tmdbId < 0 ? watchProviders(tmdbId, type) : readProviders(await sharedProviders(token, tmdbId, type)));

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="page flex items-center justify-between gap-3 py-4">
          <Brand />
          <a href={home()} className="text-sm text-velvet hover:underline">Sign in</a>
        </div>
      </header>

      <main className="page py-6 sm:py-10">
        {error && <p role="alert">{error}</p>}
        {!list && !error && <p className="text-muted">Opening the list.</p>}
        {list?.claimed && <p>This list now belongs to an account. Sign in to see it.</p>}
        {list?.movies && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-display text-3xl sm:text-4xl">{list.fromName} picked these for you, {list.guestName}</h1>
            <p className="mt-2 mb-8 text-muted">Choose a title to see where to watch it, and tick it off when you have seen it. No account needed.</p>
            <GenreShelves rows={list.movies} onOpen={setOpenId} emptyText="Nothing has been added yet." />

            <section className="mt-14 max-w-sm border-t border-line pt-8">
              <h2 className="font-display text-2xl">Want to suggest too?</h2>
              <p className="mt-1 text-sm text-muted">A username and password are enough. This list moves into your account.</p>
              <AnimatePresence mode="wait">
                {joining ? (
                  <motion.form key="form" onSubmit={join} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-4 overflow-hidden p-1">
                    <AccountFields value={form} onChange={setForm} />
                    {formError && <p role="alert" className="text-sm text-velvet">{formError}</p>}
                    <button disabled={busy} className="rounded-md bg-velvet px-4 py-3 text-white hover:bg-velvet-dark disabled:opacity-60">{busy ? 'Signing up' : 'Sign up'}</button>
                  </motion.form>
                ) : (
                  <button key="start" onClick={() => { setForm({ ...emptyAccount, username: list.guestName }); setJoining(true); }} className="mt-4 rounded-md bg-velvet px-4 py-3 text-white transition-colors hover:bg-velvet-dark">Sign up</button>
                )}
              </AnimatePresence>
            </section>
          </motion.div>
        )}
      </main>

      <footer className="page pb-8 text-xs text-muted">
        <details>
          <summary className="w-fit cursor-pointer">Credits</summary>
          <p className="mt-1">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data is provided by JustWatch.</p>
        </details>
      </footer>

      <AnimatePresence>
        {open && <MovieDialog key={open.id} movie={open} loadProviders={load} onToggle={toggle} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </div>
  );
}
