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
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  if (forgot) return (
    <form noValidate onSubmit={async (e) => { e.preventDefault(); setBusy(true); await post('/api/admin/auth/forgot', { email: f.email }); setBusy(false); setSent(true); }}>
      {sent ? <p className="note">If that email belongs to an admin, a reset link is on its way. Open it on this device.</p> : <>
        <label className="f"><span>Your admin email</span><input type="email" autoComplete="email" value={f.email || ''} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <button className="b p" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Email me a reset link'}</button></>}
      <button type="button" className="b g" onClick={() => { setForgot(false); setSent(false); }}>Back to sign in</button>
    </form>
  );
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
      <button type="button" className="b g" onClick={() => setForgot(true)}>Forgot password?</button>
    </form>
  );
}

export function SetupForm() {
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
      {field('code', 'Setup code', 'password', 'off', 'The one-time code from your developer.')}
      {field('name', 'Your name', 'text', 'name')}
      {field('email', 'Email', 'email', 'email')}
      {field('password', 'Choose a password', 'password', 'new-password', 'At least 10 characters.')}
      {top && <p className="err" role="alert">{top}</p>}
      <button className="b p" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create admin account'}</button>
    </form>
  );
}
