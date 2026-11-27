'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CartBadge, useCart } from './CartProvider';
import { PhoneIcon, BagIcon, BurgerIcon } from './icons';

export function Header({ phone, logo, announcement }: { phone: string; logo: string; announcement: string[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { count } = useCart();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  const links: [string, string][] = [['/shop', 'Shop'], ['/#categories', 'Categories'], ['/about', 'Our story'], ['/gallery', 'Gallery'], ['/contact', 'Contact']];
  const nav = links.map(([h, t]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}>{t}</Link>);
  const ann = announcement.filter(Boolean);
  return (
    <>
      {ann.length > 0 && (
        <div className="ann" aria-label="Announcements"><div className="marq">
          {[...ann, ...ann].map((t, i) => <span key={i} aria-hidden={i >= ann.length ? true : undefined}>{t}</span>)}
        </div></div>
      )}
      <header className="hdr"><div className="wrap">
        <Link href="/" className="brand"><img src={logo} alt="Shetty's Homemade Foods" /><span><b>Shetty&apos;s</b><small>Homemade Foods</small></span></Link>
        <nav className="nav" aria-label="Main">{nav}</nav>
        <div className="tools">
          <a className="ic" href={'tel:' + phone.replace(/\s/g, '')} aria-label={'Call ' + phone}><PhoneIcon /></a>
          <Link className="ic dark" href="/cart" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}><BagIcon /><CartBadge /></Link>
          <button className="ic menu-btn" type="button" aria-label="Menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><BurgerIcon /></button>
        </div>
      </div>
      <nav className={'menu' + (open ? ' open' : '')} id="menu" aria-label="Mobile">{nav}<Link href="/track">Track your order</Link><Link href="/cart">Your cart</Link></nav>
      </header>
    </>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 500);
    window.addEventListener('scroll', on, { passive: true }); on();
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <button type="button" className={'totop' + (show ? ' show' : '')} aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </button>
  );
}
