'use client';
import { useEffect, useState } from 'react';
import { api, useUI } from './ui';
import { Field, FieldInput } from './Resource';

/** Edits one section of the settings with a simple list of fields. */
export function SettingsForm({ section, title, sub, fields, children }: { section: string; title?: string; sub?: string; fields: Field[]; children?: (v: any, set: (k: string, x: any) => void) => React.ReactNode }) {
  const { toast } = useUI();
  const [v, setV] = useState<any>(null); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { api('/api/admin/settings').then((r) => setV(r.settings?.[section] || {})); }, [section]);
  if (!v) return <p className="loading">Loading…</p>;
  const set = (k: string, x: any) => { setV((o: any) => ({ ...o, [k]: x })); setDirty(true); };
  return (
    <form noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await api('/api/admin/settings', 'PUT', { section, value: v });
      setBusy(false); if (r.ok) { setDirty(false); toast(<>Saved. <a href="/" target="_blank" rel="noopener">View the site</a></>); } else setErr(r.error);
    }}>
      {title && <section className="card">{title && <h2>{title}</h2>}{sub && <p className="muted" style={{ marginBottom: 12 }}>{sub}</p>}
        <div className="fg c2">{fields.map((f) => <FieldInput key={f.k} f={f} v={v[f.k]} set={(x) => set(f.k, x)} folder="site" />)}</div></section>}
      {children && children(v, set)}
      {err && <p className="err">{err}</p>}
      <div className="savebar"><span className="dirty">{dirty ? 'Unsaved changes' : ''}</span><button className="b p" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  );
}
