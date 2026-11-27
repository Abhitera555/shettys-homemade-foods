'use client';
import { Resource } from '@/components/admin/Resource';
export default function Testimonials() {
  return <Resource c={{
    table: 'testimonials', title: 'Testimonials', singular: 'testimonial', sortable: true,
    sub: 'Customer reviews shown on the home page. Only tick “Verified” for reviews from real orders.',
    defaults: { published: true, rating: 5 },
    cols: [
      { label: 'Customer', render: (r) => <span><span className="nm">{r.name}</span><span className="sub">{r.location}</span></span> },
      { label: 'Review', render: (r) => <span className="sub" style={{ maxWidth: 420, display: 'block' }}>{'★'.repeat(r.rating)} {String(r.body).slice(0, 110)}{r.body.length > 110 ? '…' : ''}</span> },
      { label: 'Status', render: (r) => <>{r.published ? <span className="pill ok">Shown</span> : <span className="pill out">Hidden</span>} {r.verified && <span className="pill info">Verified</span>}</> },
    ],
    fields: [
      { k: 'name', label: 'Customer name', type: 'text' },
      { k: 'location', label: 'City (optional)', type: 'text' },
      { k: 'body', label: 'Review', type: 'textarea' },
      { k: 'rating', label: 'Stars', type: 'select', options: [['5', '★★★★★ 5'], ['4', '★★★★ 4'], ['3', '★★★ 3'], ['2', '★★ 2'], ['1', '★ 1']] },
      { k: 'verified', label: 'Verified buyer', type: 'bool' },
      { k: 'published', label: 'Show on the website', type: 'bool' },
    ],
  }} />;
}
