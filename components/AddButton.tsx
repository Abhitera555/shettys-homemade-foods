'use client';
import { useState } from 'react';
import { useCart, CartLine } from './CartProvider';
import { ChatIcon } from './icons';

export function AddButton({ line }: { line: Omit<CartLine, 'qty'> }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={'add' + (done ? ' done' : '')} onClick={() => { add(line, 1); setDone(true); setTimeout(() => setDone(false), 1400); }}>
      {done ? 'Added ✓' : 'Add to cart'}
    </button>
  );
}
export function WaButton({ href, label }: { href: string; label: string }) {
  return <a className="w" href={href} aria-label={label}><ChatIcon /></a>;
}
