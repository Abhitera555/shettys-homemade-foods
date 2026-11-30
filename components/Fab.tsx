'use client';
import { usePathname } from 'next/navigation';
import { ChatIcon } from './icons';

/** Floating WhatsApp button. Hidden on cart/checkout, which have their own WhatsApp button, so it never covers the total. */
export function Fab({ href }: { href: string }) {
  const path = usePathname();
  if (/^\/(cart|checkout)/.test(path)) return null;
  return <a className="fab" href={href} aria-label="Chat with us on WhatsApp" title="Chat with us on WhatsApp"><ChatIcon size={26} /></a>;
}
