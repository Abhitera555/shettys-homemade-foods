'use client';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

type Confirm = { title: string; body?: string; yes?: string; danger?: boolean };
type Ctx = { toast: (m: React.ReactNode) => void; confirm: (c: Confirm) => Promise<boolean> };
const C = createContext<Ctx>({ toast: () => {}, confirm: async () => false });
export const useUI = () => useContext(C);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const [cf, setCf] = useState<Confirm | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});
  const dlg = useRef<HTMLDialogElement>(null);
  const t = useRef<any>(null);
  const toast = useCallback((m: React.ReactNode) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), 3600); }, []);
  const confirm = useCallback((c: Confirm) => new Promise<boolean>((res) => {
    resolver.current = res; setCf(c); setTimeout(() => dlg.current?.showModal(), 0);
  }), []);
  const done = (v: boolean) => { dlg.current?.close(); setCf(null); resolver.current(v); };
  return (
    <C.Provider value={{ toast, confirm }}>
      {children}
      <div className={'atoast' + (msg ? ' show' : '')} role="status" aria-live="polite">{msg}</div>
      <dialog ref={dlg} className="dlg" onCancel={(e) => { e.preventDefault(); done(false); }}>
        {cf && <><h2>{cf.title}</h2>{cf.body && <p>{cf.body}</p>}
          <div className="acts"><button type="button" className="b g" onClick={() => done(false)}>Cancel</button>
            <button type="button" className={'b ' + (cf.danger ? 'd' : 'p')} onClick={() => done(true)} autoFocus>{cf.yes || 'OK'}</button></div></>}
      </dialog>
    </C.Provider>
  );
}

/** JSON fetch for admin APIs. Returns { ok, ...data } and never throws. */
export async function api(url: string, method = 'GET', data?: any): Promise<any> {
  try {
    const r = await fetch(url, { method, headers: data ? { 'Content-Type': 'application/json' } : undefined, body: data ? JSON.stringify(data) : undefined, cache: 'no-store' });
    if (r.status === 401) { window.location.href = '/admin/login'; return { ok: false, error: 'Please sign in again.' }; }
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, ...j };
  } catch { return { ok: false, error: 'Couldn’t reach the server. Check your connection.' }; }
}

export const R = (n: any) => '₹' + Math.round(Number(n || 0)).toLocaleString('en-IN');
