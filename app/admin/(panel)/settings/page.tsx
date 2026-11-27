'use client';
import { SettingsForm } from '@/components/admin/SettingsForm';
export default function General() {
  return (
    <>
      <h1 className="h">General settings</h1>
      <p className="hsub">Business details shown in the header, footer, contact page and invoices.</p>
      <SettingsForm section="business" title="Business details" fields={[
        { k: 'name', label: 'Business name', type: 'text' },
        { k: 'tagline', label: 'Tagline', type: 'text' },
        { k: 'phone', label: 'Phone number', type: 'text', placeholder: '+91 82973 82940' },
        { k: 'whatsapp', label: 'WhatsApp number', type: 'text', hint: 'With country code, e.g. 918297382940.' },
        { k: 'email', label: 'Email', type: 'text' },
        { k: 'hours', label: 'Business hours', type: 'text', placeholder: 'Mon–Sat, 9 am – 7 pm' },
        { k: 'address', label: 'Address or delivery location', type: 'text', wide: true },
        { k: 'instagram', label: 'Instagram link', type: 'text', placeholder: 'https://instagram.com/…' },
        { k: 'facebook', label: 'Facebook link', type: 'text' },
        { k: 'gst', label: 'GSTIN (if registered)', type: 'text', hint: 'Printed on invoices.' },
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
