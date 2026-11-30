import Link from 'next/link';
import { Settings, waLink } from '@/lib/settings';
import { Fab } from './Fab';

export function Footer({ s, categories, pages }: { s: Settings; categories: { name: string; slug: string }[]; pages: { slug: string; title: string }[] }) {
  const b = s.business;
  const extra = [b.email, b.address, b.hours].filter(Boolean);
  return (
    <>
      <footer className="ft" id="contact"><div className="wrap">
        <div className="cols">
          <div className="brandcol">
            <img src={b.logo} alt={b.name} />
            <span>{s.footer.about || b.tagline}</span>
            <a className="tel" href={'tel:' + b.phone.replace(/\s/g, '')}>{b.phone}</a>
            <a className="wl" href={waLink(s, `Hi ${b.name}, I have a question`)}>Chat on WhatsApp</a>
            {extra.length > 0 && <span style={{ fontSize: 14 }}>{extra.join(' · ')}</span>}
            {(b.instagram || b.facebook) && (
              <span style={{ display: 'flex', gap: 14 }}>
                {b.instagram && <a href={b.instagram} rel="noopener" target="_blank">Instagram</a>}
                {b.facebook && <a href={b.facebook} rel="noopener" target="_blank">Facebook</a>}
              </span>
            )}
          </div>
          <div><h4>Shop</h4><Link href="/shop">All products</Link>{categories.slice(0, 6).map((c) => <Link key={c.slug} href={`/shop?c=${c.slug}`}>{c.name}</Link>)}</div>
          <div><h4>About</h4><Link href="/about">Our story</Link><Link href="/gallery">Gallery</Link><Link href="/contact">Contact us</Link><Link href="/track">Track your order</Link>{pages.some((p) => p.slug === 'faq') && <Link href="/faq">FAQ</Link>}<Link href="/contact#grievance">Grievance redressal</Link></div>
          <div><h4>Policies</h4>{pages.filter((p) => !['about', 'faq'].includes(p.slug)).map((p) => <Link key={p.slug} href={'/' + p.slug}>{p.title}</Link>)}</div>
        </div>
        <div className="bot legal">
          <span>© {new Date().getFullYear()} {b.legal_name && b.legal_name !== b.name ? `${b.legal_name} (${b.name})` : b.name}</span>
          {b.address && <span>{b.address}</span>}
          {(b.fssai || b.gst) && <span>{b.fssai ? `FSSAI Lic. No. ${b.fssai}` : ''}{b.fssai && b.gst ? ' · ' : ''}{b.gst ? `GSTIN ${b.gst}` : ''}</span>}
        </div>
      </div></footer>
      <Fab href={waLink(s, `Hi ${b.name}, I have a question`)} />
    </>
  );
}
