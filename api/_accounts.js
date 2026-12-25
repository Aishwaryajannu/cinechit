// Shared by create-user.js and share.js. Server only.
import { createClient } from '@supabase/supabase-js';
import { cleanUsername, toEmail, USERNAME_RULE } from '../src/lib/username.js';

export function adminClient() {
  const url = process.env.VITE_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return null;
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** A username and password are enough. Email is optional. */
export async function createAccount(admin, body) {
  const username = String(body?.username || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  if (!username || username.length > 40 || password.length < 8) {
    return { error: 'Enter a username and a password of at least 8 characters.' };
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Check the email address, or leave it empty.' };
  if (!email && !USERNAME_RULE.test(cleanUsername(username))) {
    return { error: 'Without an email, use 3 to 20 English letters, numbers, spaces, dots or underscores.' };
  }
  const { data, error } = await admin.auth.admin.createUser({
    email: email || toEmail(username), password, email_confirm: true, user_metadata: { name: username },
  });
  if (error) {
    const taken = email ? 'That email already has an account.' : 'That username is already taken.';
    return { error: error.code === 'email_exists' ? taken : error.message };
  }
  return { id: data.user.id };
}
