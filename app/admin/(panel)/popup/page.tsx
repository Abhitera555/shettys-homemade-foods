'use client';
import { SettingsForm } from '@/components/admin/SettingsForm';

export default function Popup() {
  return (
    <>
      <h1 className="h">Festival video</h1>
      <p className="hsub">A short video that pops up on the website for an occasion or festival, with a “Shop” button and a close button so customers don’t have to wait for it to end. Each visitor sees it once; uploading a new video shows it to everyone again.</p>
      <SettingsForm section="popup" title="Popup"
        sub="Keep it short (10–30 seconds) and under about 20 MB so it starts quickly on mobile data. Upright (phone) videos look best."
        fields={[
          { k: 'enabled', label: 'Show the popup on the website', type: 'bool', wide: true },
          { k: 'video', label: 'Video', type: 'video', wide: true, hint: 'MP4. Sound plays if the visitor’s browser allows it; otherwise there’s a “Tap for sound” button.' },
          { k: 'poster', label: 'Cover picture (optional)', type: 'image', hint: 'Shown while the video loads.' },
          { k: 'title', label: 'Short line under the video (optional)', type: 'text', placeholder: 'Diwali specials are here' },
          { k: 'cta_label', label: 'Shop button text', type: 'text', placeholder: 'Shop now' },
          { k: 'cta_href', label: 'Shop button goes to', type: 'text', placeholder: '/shop', hint: 'A page on this site, like /shop or /shop?c=laddus, or a full https:// link.' },
          { k: 'starts_at', label: 'Start showing (optional)', type: 'date' },
          { k: 'ends_at', label: 'Stop showing (optional)', type: 'date' },
          { k: 'where', label: 'Where it pops up', type: 'select', options: [['home', 'Home page only'], ['all', 'Every shop page (not cart or checkout)']] },
          { k: 'delay', label: 'Seconds before it appears', type: 'number', placeholder: '2' },
        ]} />
      <p className="muted">After saving, <a href="/?popup=preview" target="_blank" rel="noopener">preview it on the website</a> (the preview ignores dates and shows it even if you closed it before).</p>
    </>
  );
}
