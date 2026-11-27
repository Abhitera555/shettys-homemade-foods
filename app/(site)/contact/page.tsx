import type { Metadata } from 'next';
import { getSettings, waLink } from '@/lib/settings';
import { ContactForm } from '@/components/Forms';
export const metadata: Metadata = { title: 'Contact us', alternates: { canonical: '/contact' } };
export default async function Contact() {
  const s = await getSettings(); const b = s.business;
  return (
    <main className="wrap narrow">
      <h1 className="ph1">Contact us</h1>
      <p className="psub">Questions about a product, a bulk or festival order, or an order you’ve placed? We usually reply the same day.</p>
      <div className="contact-ways">
        <a className="btn wa" href={waLink(s, `Hi ${b.name}, I have a question`)}>Chat on WhatsApp</a>
        <a className="btn ghost" href={'tel:' + b.phone.replace(/\s/g, '')}>Call {b.phone}</a>
        {b.email && <a className="btn ghost" href={'mailto:' + b.email}>{b.email}</a>}
        {b.instagram && <a className="btn ghost" href={b.instagram} target="_blank" rel="noopener">Instagram</a>}
      </div>
      {(b.address || b.hours) && <p className="psub">{b.address}{b.address && b.hours ? ' · ' : ''}{b.hours}</p>}
      <h2 className="h2s">Send us a message</h2>
      <ContactForm />
    </main>
  );
}
