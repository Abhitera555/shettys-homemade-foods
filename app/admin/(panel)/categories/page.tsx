'use client';
import { Resource } from '@/components/admin/Resource';
export default function Categories() {
  return <Resource c={{
    table: 'categories', title: 'Categories', singular: 'category', sortable: true, folder: 'categories',
    sub: 'Categories show on the home page and as filters in the shop, in this order.',
    defaults: { enabled: true },
    cols: [
      { label: 'Category', render: (r) => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img className="th" src={r.image || '/img/logo.webp'} alt="" /><span><span className="nm">{r.name}</span><span className="sub">/shop?c={r.slug}</span></span></span> },
      { label: 'Status', render: (r) => <span className={'pill ' + (r.enabled ? 'ok' : 'out')}>{r.enabled ? 'Shown' : 'Hidden'}</span> },
    ],
    fields: [
      { k: 'name', label: 'Name', type: 'text', placeholder: 'e.g. Homemade Pickles' },
      { k: 'slug', label: 'Web address', type: 'slug', hint: 'Leave empty to make one from the name.' },
      { k: 'image', label: 'Category photo', type: 'image' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'enabled', label: 'Show this category on the website', type: 'bool', wide: true },
      { k: 'seo_title', label: 'SEO title (optional)', type: 'text' },
      { k: 'seo_description', label: 'SEO description (optional)', type: 'text' },
    ],
  }} />;
}
