'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { UIProvider, api } from './ui';

type Item = [string, string, string?];
const NAV: [string, Item[]][] = [
  ['Overview', [['/admin', 'Dashboard'], ['/admin/reports', 'Reports']]],
  ['Shop', [['/admin/orders', 'Orders', 'orders'], ['/admin/products', 'Products'], ['/admin/categories', 'Categories'], ['/admin/coupons', 'Coupons & discounts'], ['/admin/customers', 'Customers']]],
  ['Website', [['/admin/home', 'Homepage'], ['/admin/banners', 'Banners'], ['/admin/popup', 'Festival video'], ['/admin/gallery', 'Gallery & media'], ['/admin/testimonials', 'Testimonials'], ['/admin/pages', 'Pages']]],
  ['Inbox', [['/admin/enquiries', 'Enquiries', 'enquiries'], ['/admin/subscribers', 'Newsletter']]],
  ['Settings', [['/admin/shipping', 'Shipping & delivery'], ['/admin/payments', 'Payments'], ['/admin/settings', 'General settings'], ['/admin/profile', 'Profile & admins']]],
];

export function Shell({ children, name, email, counts }: { children: React.ReactNode; name: string; email: string; counts: Record<string, number> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const cur = (h: string) => (h === '/admin' ? path === '/admin' : path === h || path.startsWith(h + '/'));
  const title = NAV.flatMap((g) => g[1]).find((i) => cur(i[0]))?.[1] || 'Admin';
  return (
    <div className="adm">
      <UIProvider>
        {open && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
        <aside className={'side' + (open ? ' open' : '')} aria-label="Admin navigation">
          <Link href="/admin" className="brand"><img src="/img/logo.webp" alt="" /><span><b>Shetty&apos;s</b><small>Admin</small></span></Link>
          <nav>
            {NAV.map(([g, items]) => (
              <div key={g}><h6>{g}</h6>
                {items.map(([h, t, c]) => <Link key={h} href={h} aria-current={cur(h) ? 'page' : undefined}>{t}{c && counts[c] ? <span className="n">{counts[c]}</span> : null}</Link>)}
              </div>
            ))}
          </nav>
          <div className="me">{name || email}<br /><button type="button" onClick={async () => { await api('/api/admin/auth/logout', 'POST', {}); window.location.href = '/admin/login'; }}>Sign out</button></div>
        </aside>
        <div className="main">
          <div className="bar">
            <button type="button" className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <span className="t">{title}</span>
            <a className="view" href="/" target="_blank" rel="noopener">View shop ↗</a>
          </div>
          <div className="content">{children}</div>
        </div>
      </UIProvider>
    </div>
  );
}
