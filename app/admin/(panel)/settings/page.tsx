'use client';
import { SettingsForm } from '@/components/admin/SettingsForm';
export default function General() {
  return (
    <>
      <h1 className="h">General settings</h1>
      <p className="hsub">Business details shown in the header, footer, contact page and invoices.</p>
      <SettingsForm section="business" title="Business details" fields={[
        { k: 'name', label: 'Shop name (brand)', type: 'text' },
        { k: 'legal_name', label: 'Registered business name', type: 'text', hint: 'Exactly as on your PAN, GST or FSSAI certificate, e.g. the proprietor’s name. Razorpay checks this.' },
        { k: 'tagline', label: 'Tagline', type: 'text' },
        { k: 'phone', label: 'Phone number', type: 'text', placeholder: '+91 82973 82940' },
        { k: 'whatsapp', label: 'WhatsApp number', type: 'text', hint: 'With country code, e.g. 918297382940.' },
        { k: 'email', label: 'Email', type: 'text' },
        { k: 'hours', label: 'Business hours', type: 'text', placeholder: 'Mon–Sat, 9 am – 7 pm' },
        { k: 'address', label: 'Full business address', type: 'text', wide: true, hint: 'Door no., street, area, city, PIN. Shown on the Contact page, invoices and policies (required by Razorpay and consumer law).' },
        { k: 'fssai', label: 'FSSAI licence / registration number', type: 'text', hint: '14 digits. Must be shown on the website and invoices for selling food.' },
        { k: 'instagram', label: 'Instagram link', type: 'text', placeholder: 'https://instagram.com/…' },
        { k: 'facebook', label: 'Facebook link', type: 'text' },
        { k: 'gst', label: 'GSTIN (if registered)', type: 'text', hint: 'Leave empty until you register. Once added, new invoices become Tax Invoices with a GST breakdown, using each product’s HSN code and GST rate (set them on the product pages first).' },
        { k: 'state', label: 'State of the business', type: 'text', placeholder: 'Karnataka', hint: 'Used on invoices to split GST into CGST + SGST (same state) or IGST (other states).' },
        { k: 'jurisdiction', label: 'City for legal matters', type: 'text', hint: 'Used in the Terms (courts of this city). Usually where the business is registered.' },
        { k: 'grievance_name', label: 'Grievance officer name', type: 'text', hint: 'Required by the Consumer Protection (E-Commerce) Rules. Can be the owner.' },
        { k: 'grievance_designation', label: 'Grievance officer designation', type: 'text' },
        { k: 'grievance_email', label: 'Grievance officer email', type: 'text', hint: 'Leave empty to use the business email.' },
        { k: 'grievance_phone', label: 'Grievance officer phone', type: 'text', hint: 'Leave empty to use the business phone.' },
        { k: 'logo', label: 'Logo', type: 'image' },
      ]}>
        {(v, set) => (
          <section className="card"><h2>Announcement bar</h2><p className="muted" style={{ marginBottom: 10 }}>The scrolling messages at the very top of the site. One per line.</p>
            <label className="f"><span className="sr">Messages</span><textarea rows={4} value={(v.announcement || []).join('\n')} onChange={(e) => set('announcement', e.target.value.split('\n').map((x) => x.trim()).filter(Boolean))} /></label>
          </section>
        )}
      </SettingsForm>
      <div style={{ marginTop: 18 }}>
        <SettingsForm section="seo" title="Search engines & sharing" sub="How the site appears on Google and when shared on WhatsApp or social media." fields={[
          { k: 'title', label: 'Site title', type: 'text', wide: true },
          { k: 'description', label: 'Site description', type: 'textarea', hint: 'About 150 characters.' },
          { k: 'og_image', label: 'Sharing picture', type: 'image' },
        ]} />
      </div>
      <div style={{ marginTop: 18 }}>
        <SettingsForm section="footer" title="Footer" fields={[{ k: 'about', label: 'Short line under the logo', type: 'textarea' }]} />
      </div>
    </>
  );
}
