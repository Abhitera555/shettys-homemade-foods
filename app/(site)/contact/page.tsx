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
      <dl className="biz">
        <dt>Business</dt><dd>{b.legal_name && b.legal_name !== b.name ? <>{b.legal_name}<br /><small>trading as {b.name}</small></> : b.name}</dd>
        {b.address && <><dt>Address</dt><dd>{b.address}</dd></>}
        <dt>Phone / WhatsApp</dt><dd><a href={'tel:' + b.phone.replace(/\s/g, '')}>{b.phone}</a></dd>
        {b.email && <><dt>Email</dt><dd><a href={'mailto:' + b.email}>{b.email}</a></dd></>}
        <dt>Hours</dt><dd>{b.hours || 'Monday to Saturday, 10 am to 6 pm'}</dd>
        {b.fssai && <><dt>FSSAI Lic. No.</dt><dd>{b.fssai}</dd></>}
        {b.gst && <><dt>GSTIN</dt><dd>{b.gst}</dd></>}
      </dl>
      <h2 className="h2s">Send us a message</h2>
      <ContactForm />
      <section id="grievance" className="griev">
        <h2 className="h2s">Grievance redressal</h2>
        <p>If you’re unhappy with an order or how we handled a request, contact our grievance officer. We acknowledge every complaint within 48 hours and resolve it within one month.</p>
        <dl className="biz">
          <dt>Name</dt><dd>{b.grievance_name || '—'}</dd>
          <dt>Designation</dt><dd>{b.grievance_designation || 'Grievance Officer'}</dd>
          <dt>Email</dt><dd>{(b.grievance_email || b.email) ? <a href={'mailto:' + (b.grievance_email || b.email)}>{b.grievance_email || b.email}</a> : '—'}</dd>
          <dt>Phone</dt><dd>{b.grievance_phone || b.phone}</dd>
        </dl>
      </section>
    </main>
  );
}
