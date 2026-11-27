'use client';
import { Resource } from '@/components/admin/Resource';
const PL: [string, string][] = [['home_hero', 'Home page hero'], ['promo', 'Promotion'], ['seasonal', 'Seasonal'], ['category', 'Category']];
export default function Banners() {
  return <Resource c={{
    table: 'banners', title: 'Banners', singular: 'banner', sortable: true, folder: 'banners',
    sub: 'Home page hero banners replace the main hero picture and text. With more than one, they rotate. Set dates to schedule a festival banner.',
    defaults: { placement: 'home_hero', enabled: true },
    filters: [{ k: 'placement', label: 'Where', options: PL }],
    cols: [
      { label: 'Banner', render: (r) => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img className="th" src={r.image} alt="" /><span><span className="nm">{r.title || '(no title)'}</span><span className="sub">{PL.find((p) => p[0] === r.placement)?.[1]}</span></span></span> },
      { label: 'Dates', render: (r) => r.starts_at || r.ends_at ? `${r.starts_at ? new Date(r.starts_at).toLocaleDateString('en-IN') : 'now'} – ${r.ends_at ? new Date(r.ends_at).toLocaleDateString('en-IN') : 'no end'}` : 'Always' },
      { label: 'Status', render: (r) => <span className={'pill ' + (r.enabled ? 'ok' : 'out')}>{r.enabled ? 'On' : 'Off'}</span> },
    ],
    fields: [
      { k: 'placement', label: 'Where it shows', type: 'select', options: PL },
      { k: 'image', label: 'Banner image', type: 'image' },
      { k: 'title', label: 'Headline', type: 'text' },
      { k: 'subtitle', label: 'Subtitle', type: 'textarea' },
      { k: 'cta_text', label: 'Button text', type: 'text', placeholder: 'Shop now' },
      { k: 'cta_url', label: 'Button link', type: 'text', placeholder: '/shop?c=seasonal' },
      { k: 'starts_at', label: 'Show from (optional)', type: 'date' },
      { k: 'ends_at', label: 'Show until (optional)', type: 'date' },
      { k: 'enabled', label: 'Banner is on', type: 'bool', wide: true },
    ],
  }} />;
}
