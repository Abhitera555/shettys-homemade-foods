'use client';
import { Resource } from '@/components/admin/Resource';
export default function Pages() {
  return <Resource c={{
    table: 'pages', title: 'Pages', singular: 'page', sortable: true,
    sub: 'About us, FAQ and policy pages. Pages marked “In footer” are linked at the bottom of every page.',
    defaults: { published: true, in_footer: true },
    cols: [
      { label: 'Page', render: (r) => <span><span className="nm">{r.title}</span><span className="sub">/{r.slug}</span></span> },
      { label: 'Updated', render: (r) => new Date(r.updated_at).toLocaleDateString('en-IN') },
      { label: 'Status', render: (r) => <>{r.published ? <span className="pill ok">Published</span> : <span className="pill out">Draft</span>} {r.in_footer && <span className="pill info">In footer</span>}</> },
      { label: 'View', render: (r) => <a href={'/' + r.slug} target="_blank" rel="noopener">Open ↗</a> },
    ],
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'slug', label: 'Web address', type: 'slug', hint: 'e.g. refund-policy → yoursite.com/refund-policy' },
      { k: 'body', label: 'Content', type: 'markdown', hint: 'Start a line with ## for a heading, - for a bullet. **bold**, [link text](https://…). Leave a blank line between paragraphs.' },
      { k: 'seo_title', label: 'SEO title (optional)', type: 'text' },
      { k: 'seo_description', label: 'SEO description (optional)', type: 'text' },
      { k: 'published', label: 'Published', type: 'bool' },
      { k: 'in_footer', label: 'Link in footer', type: 'bool' },
    ],
  }} />;
}
