import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import * as db from './lib/db';
import { Brand } from './brand';
import SignIn from './components/SignIn';
import MyMovies from './components/MyMovies';
import Suggest from './components/Suggest';
import Admin from './components/Admin';
import People from './components/People';
import MovieDialog from './components/MovieDialog';
import SharedPage from './components/SharedPage';

const TABS = [['mine', 'My movies'], ['suggest', 'Suggest'], ['people', 'Invite']];

const query = new URLSearchParams(window.location.search);

export default function App() {
  const token = query.get('share');
  return token ? <SharedPage token={token} /> : <MemberApp />;
}

function MemberApp() {
  const [lists, setLists] = useState([]);
  const [tab, setTab] = useState('mine');
  const [userId, setUserId] = useState(db.isDemo ? query.get('as') || 'u1' : undefined);
  const [profiles, setProfiles] = useState([]);
  const [everyone, setEveryone] = useState([]); // used by the preview menu only
  const [rows, setRows] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [notice, setNotice] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!db.isDemo) db.currentUserId().then(setUserId);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [p, s, l] = await Promise.all([db.listProfiles(), db.listSuggestions(), db.listShareLists()]);
      setLists(l);
      setProfiles(p);
      setRows(s);
      setEveryone(p);
      if (db.isDemo) {
        const [dp, ds, dl] = db.demoScope(userId, p, s, l);
        setProfiles(dp); setRows(ds); setLists(dl);
      }
      setLoaded(true);
    } catch (e) {
      setNotice(e.message);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    refresh();
    return db.subscribe(refresh);
  }, [userId, refresh]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  /** Runs a change, reloads the lists and reports the outcome. */
  const run = async (action, message) => {
    try {
      await action();
      await refresh();
      if (message) setNotice(message);
      return true;
    } catch (e) {
      setNotice(e.message);
      return false;
    }
  };

  if (userId === undefined) return null;
  if (!userId) return <SignIn onSignedIn={setUserId} />;

  const me = profiles.find((p) => p.id === userId);
  const open = rows.find((r) => r.id === openId);
  const tabs = me?.is_admin ? [...TABS, ['admin', 'Admin']] : TABS;

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="page flex flex-wrap items-center justify-between gap-3 py-4">
          <Brand />
          <div className="flex items-center gap-4 text-sm">
            {db.isDemo ? (
              <label className="flex items-center gap-2 text-muted">
                Preview as
                <select
                  className="rounded-md border border-line bg-white px-2 py-1.5 text-ink"
                  value={userId}
                  onChange={(e) => { setUserId(e.target.value); setOpenId(null); setTab('mine'); }}
                >
                  {everyone.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            ) : (
              <>
                <span className="text-muted">Signed in as {me?.name}</span>
                <button className="text-velvet hover:underline" onClick={async () => { await db.signOut(); setUserId(null); setRows([]); setLoaded(false); }}>
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      {/* A bar at the bottom on phones, a row under the header on larger screens. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] sm:static sm:border-t-0 sm:border-b sm:pb-0">
        <div className="page flex sm:gap-8">
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`relative min-h-12 flex-1 py-3 text-sm sm:flex-none sm:text-base ${tab === id ? 'text-ink' : 'text-muted hover:text-ink'}`}>
              {label}
              {tab === id && <motion.span layoutId="nav-line" className="absolute inset-x-0 top-0 h-0.5 bg-velvet sm:top-auto sm:bottom-0" />}
            </button>
          ))}
        </div>
      </nav>

      <main className="page py-6 sm:py-10">
        <AnimatePresence mode="wait">
          {!loaded || !me ? (
            <p key="loading" className="text-muted">Loading your lists.</p>
          ) : (
            <motion.div key={`${me.id}-${tab}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {tab === 'mine' && <MyMovies me={me} profiles={profiles} rows={rows} onOpen={setOpenId} />}
              {tab === 'suggest' && <Suggest me={me} lists={lists} profiles={profiles} rows={rows} run={run} onOpen={setOpenId} />}
              {tab === 'admin' && me.is_admin && <Admin me={me} profiles={profiles} lists={lists} rows={rows} onOpen={setOpenId} />}
              {tab === 'people' && <People me={me} profiles={profiles} lists={lists} rows={rows} run={run} onOpen={setOpenId} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="page pb-28 text-xs leading-relaxed text-muted sm:pb-8">
        {db.isDemo && <p>Preview mode with sample movies. Lists are saved only in this browser.</p>}
        {/* <details>
          <summary className="w-fit cursor-pointer">Credits</summary>
          <p className="mt-1">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data is provided by JustWatch.</p>
        </details> */}
      </footer>

      <AnimatePresence>
        {open && <MovieDialog key={open.id} movie={open} me={me} profiles={profiles} lists={lists} run={run} onClose={() => setOpenId(null)} />}
      </AnimatePresence>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 sm:bottom-6 flex justify-center px-4">
        <AnimatePresence>
          {notice && (
            <motion.p
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
              className="rounded-md bg-ink px-5 py-3 text-sm text-white shadow-lg"
            >
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}