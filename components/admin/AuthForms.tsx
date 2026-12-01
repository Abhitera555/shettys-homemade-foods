'use client';
import { useState } from 'react';

async function post(url: string, data: any) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return { ok: r.ok, ...(await r.json().catch(() => ({}))) };
}

export function LoginForm() {
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await post('/api/admin/auth/login', f);
      if (r.ok) window.location.href = '/admin'; else { setBusy(false); setErr(r.error || 'Couldn’t sign in.'); }
    }}>
      <label className="f"><span>Email</span><input type="email" autoComplete="username" value={f.email || ''} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className="f"><span>Password</span><input type="password" autoComplete="current-password" value={f.password || ''} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="b p" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <a className="b g" href="/admin/setup">Forgot password?</a>
    </form>
  );
}

export function SetupForm({ reset = false }: { reset?: boolean }) {
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState<any>({});
  const [top, setTop] = useState('');
  const [busy, setBusy] = useState(false);
  const field = (k: string, label: string, type = 'text', ac = 'off', hint = '') => (
    <label className="f"><span>{label}</span>{hint && <small>{hint}</small>}
      <input type={type} autoComplete={ac} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={err[k] ? true : undefined} />{err[k] && <em>{err[k]}</em>}</label>
  );
  return (
    <form noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setTop(''); setErr({});
      const r = await post('/api/admin/auth/setup', f);
      if (r.ok) window.location.href = '/admin'; else { setBusy(false); setTop(r.error); setErr(r.fields || {}); }
    }}>
      {field('code', 'Setup code', 'password', 'off', 'The private code from your developer.')}
      {!reset && field('name', 'Your name', 'text', 'name')}
      {field('email', reset ? 'Your admin email' : 'Email', 'email', 'email')}
      {field('password', reset ? 'New password' : 'Choose a password', 'password', 'new-password', 'At least 10 characters.')}
      {top && <p className="err" role="alert">{top}</p>}
      <button className="b p" type="submit" disabled={busy}>{busy ? (reset ? 'Saving…' : 'Creating…') : (reset ? 'Set new password' : 'Create admin account')}</button>
      {reset && <a className="b g" href="/admin/login">Back to sign in</a>}
    </form>
  );
}
