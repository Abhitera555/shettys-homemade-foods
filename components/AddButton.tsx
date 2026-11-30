'use client';
import { useState } from 'react';
import { useCart, CartLine } from './CartProvider';
import { ChatIcon } from './icons';

/** Shows "Added ✓" while this size is in the cart (as in the prototype); tapping again adds one more. */
export function AddButton({ line }: { line: Omit<CartLine, 'qty'> }) {
  const { add, lines, ready } = useCart();
  const [flash, setFlash] = useState(false);
  const qty = ready ? lines.find((l) => l.variant_id === line.variant_id)?.qty || 0 : 0;
  const added = qty > 0 || flash;
  return (
    <button type="button" className={'add' + (added ? ' added' : '')}
      aria-label={added ? `${line.name} added to cart${qty > 1 ? `, ${qty} in cart` : ''}. Tap to add one more.` : `Add ${line.name} to cart`}
      onClick={() => { add(line, 1); setFlash(true); setTimeout(() => setFlash(false), 1400); }}>
      {added ? <>Added ✓{qty > 1 ? <small> ×{qty}</small> : null}</> : 'Add to cart'}
    </button>
  );
}
export function WaButton({ href, label }: { href: string; label: string }) {
  return <a className="w" href={href} aria-label={label}><ChatIcon /></a>;
}
