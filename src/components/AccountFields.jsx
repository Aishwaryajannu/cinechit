import { useState } from 'react';

export const emptyAccount = { username: '', email: '', password: '' };

export default function AccountFields({ value, onChange, passwordLabel = 'Password' }) {
  const [show, setShow] = useState(false);
  const field = (key, label, type, extra) => (
    <label className="block text-sm">{label}
      <input className="field mt-1" type={type} value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })} {...extra} />
    </label>
  );
  return (
    <>
      {field('username', 'Username', 'text', { required: true, maxLength: 40, autoComplete: 'off' })}
      {field('password', `${passwordLabel} (8 characters or more)`, show ? 'text' : 'password', { required: true, minLength: 8, autoComplete: 'new-password' })}
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
      </label>
      {field('email', 'Email (optional)', 'email', { autoComplete: 'off' })}
    </>
  );
}
