'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

async function post(url: string, data: any) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, ...j };
}

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form id="nlform" noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      const r = await post('/api/newsletter', { email });
      setBusy(false);
      setMsg(r.ok ? { t: 'Thank you! You’re on the list.', ok: true } : { t: r.error || 'Something went wrong.', ok: false });
      if (r.ok) setEmail('');
    }}>
      <label htmlFor="nl" className="sr">Email address</label>
      <input id="nl" type="email" placeholder="Your email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={msg && !msg.ok ? true : undefined} />
      <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Subscribing…' : 'Subscribe'}</button>
      <p className={'nlmsg' + (msg ? (msg.ok ? ' ok' : ' err') : '')} role="status">{msg?.t}</p>
    </form>
  );
}

const F = ({ name, label, err, wide, children }: any) => (
  <label className={'fl' + (wide ? ' wide' : '')}><span>{label}</span>{children}{err && <em>{err}</em>}</label>
);

export function ContactForm() {
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState<any>({});
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [top, setTop] = useState('');
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  if (state === 'done') return <div className="panel-ok"><h2>Thank you, {String(f.name || '').split(' ')[0]}!</h2><p>We’ve received your message and will reply soon, usually on WhatsApp or by phone.</p></div>;
  return (
    <form className="df" noValidate onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setTop('');
      const r = await post('/api/contact', f);
      if (r.ok) setState('done'); else { setState('idle'); setErr(r.fields || {}); setTop(r.error || 'Something went wrong.'); }
    }}>
      <F label="Your name" err={err.name}><input name="name" autoComplete="name" value={f.name || ''} onChange={set('name')} aria-invalid={!!err.name || undefined} /></F>
      <F label="Mobile number" err={err.phone}><input name="phone" type="tel" inputMode="numeric" autoComplete="tel" value={f.phone || ''} onChange={set('phone')} aria-invalid={!!err.phone || undefined} /></F>
      <F label="Email (optional)" err={err.email} wide><input name="email" type="email" autoComplete="email" value={f.email || ''} onChange={set('email')} aria-invalid={!!err.email || undefined} /></F>
      <F label="What is it about?" wide><select name="subject" value={f.subject || ''} onChange={set('subject')}><option value="">General question</option><option>Product question</option><option>Bulk or festival order</option><option>An existing order</option><option>Something else</option></select></F>
      <F label="Message" err={err.message} wide><textarea name="message" rows={5} value={f.message || ''} onChange={set('message')} aria-invalid={!!err.message || undefined} /></F>
      <input name="website" tabIndex={-1} autoComplete="off" className="hp" value={f.website || ''} onChange={set('website')} aria-hidden="true" />
      {top && <p className="ferr wide" role="alert">{top}</p>}
      <button className="btn primary big wide" type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}

export function TrackForm() {
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form className="df" noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await post('/api/track', f);
      setBusy(false);
      if (r.ok && r.url) router.push(r.url); else setErr(r.error || 'Something went wrong.');
    }}>
      <F label="Order number" wide><input name="number" placeholder="e.g. SHF1001" value={f.number || ''} onChange={(e) => setF({ ...f, number: e.target.value })} autoCapitalize="characters" /></F>
      <F label="Mobile number used for the order" wide><input name="phone" type="tel" inputMode="numeric" value={f.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></F>
      {err && <p className="ferr wide" role="alert">{err}</p>}
      <button className="btn primary big wide" type="submit" disabled={busy}>{busy ? 'Finding your order…' : 'Track order'}</button>
    </form>
  );
}
