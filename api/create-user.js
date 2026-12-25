// Lets a signed-in member create an account for someone else.
import { adminClient, createAccount } from './_accounts.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const admin = adminClient();
  if (!admin) return res.status(500).json({ error: 'The server keys are not set up yet.' });

  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return res.status(401).json({ error: 'Please sign in again.' });
  const { data: member } = await admin.from('profiles').select('id').eq('id', caller.user.id).maybeSingle();
  if (!member) return res.status(403).json({ error: 'Only members can add people.' });

  const account = await createAccount(admin, req.body);
  if (account.error) return res.status(400).json({ error: account.error });
  await admin.from('profiles').update({ created_by: caller.user.id }).eq('id', account.id);
  return res.status(201).json({ id: account.id });
}
