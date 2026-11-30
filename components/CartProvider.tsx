'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type CartLine = { variant_id: string; qty: number; name: string; slug: string; image: string; label: string; price: number };
type Ctx = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  add: (l: Omit<CartLine, 'qty'>, qty?: number) => void;
  setQty: (variant_id: string, qty: number) => void;
  remove: (variant_id: string) => void;
  replace: (lines: CartLine[]) => void;
  clear: () => void;
  toast: (msg: React.ReactNode) => void;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = 'shf_cart_v2';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const timer = useRef<any>(null);

  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) setLines(v.filter((l) => l && l.variant_id && l.qty > 0)); } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) { try { setLines(JSON.parse(e.newValue || '[]')); } catch {} } };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  // every change works from the latest cart, so quick taps on several buttons are all kept
  const update = useCallback((fn: (cur: CartLine[]) => CartLine[]) => {
    setLines((cur) => {
      const next = fn(cur);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);
  const toast = useCallback((m: React.ReactNode) => {
    setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), 3400);
  }, []);

  const value: Ctx = {
    lines, ready,
    count: lines.reduce((n, l) => n + l.qty, 0),
    add: (l, qty = 1) => {
      update((lines) => {
        const cur = lines.find((x) => x.variant_id === l.variant_id);
        return cur ? lines.map((x) => (x.variant_id === l.variant_id ? { ...x, ...l, qty: Math.min(20, x.qty + qty) } : x)) : [...lines, { ...l, qty: Math.min(20, qty) }];
      });
      toast(<><b>Added:</b> {qty} × {l.name} ({l.label}) <a href="/cart">View cart</a></>);
    },
    setQty: (id, qty) => update((lines) => (qty <= 0 ? lines.filter((x) => x.variant_id !== id) : lines.map((x) => (x.variant_id === id ? { ...x, qty: Math.min(20, qty) } : x)))),
    remove: (id) => update((lines) => lines.filter((x) => x.variant_id !== id)),
    replace: (next) => update(() => next),
    clear: () => update(() => []),
    toast,
  };
  return (
    <CartCtx.Provider value={value}>
      {children}
      <div className={'toast' + (msg ? ' show' : '')} role="status" aria-live="polite">{msg}</div>
    </CartCtx.Provider>
  );
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}

export function CartBadge() {
  const { count, ready } = useCart();
  if (!ready || !count) return null;
  return <span className="badge">{count > 99 ? '99+' : count}</span>;
}
