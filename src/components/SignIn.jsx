import { useState } from 'react';
import { motion } from 'motion/react';
import { signIn } from '../lib/db';
import { Brand, TAGLINE } from '../brand';

export default function SignIn({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSignedIn(await signIn(username, password));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="w-full max-w-sm space-y-4"
      >
        <h1><Brand large /></h1>
        <p className="pb-2 text-muted">{TAGLINE} Sign in to view your list.</p>
        <label className="block text-sm">Username or email
          <input className="field mt-1" type="text" required autoCapitalize="none" spellCheck="false" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </label>
        <label className="block text-sm">Password
          <input className="field mt-1" type={show ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
        </label>
        {error && <p role="alert" className="text-sm text-velvet">{error}</p>}
        <button disabled={busy} className="w-full rounded-md bg-velvet py-3 text-white transition-colors hover:bg-velvet-dark disabled:opacity-60">
          {busy ? 'Signing in' : 'Sign in'}
        </button>
        <p className="text-xs text-muted">If you added an email to your account, sign in with that email. You stay signed in on this device.</p>
      </motion.form>
    </div>
  );
}