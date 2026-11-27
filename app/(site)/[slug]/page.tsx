import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { markdown } from '@/lib/markdown';
import { dbConfigured } from '@/lib/env';

type P = { params: Promise<{ slug: string }> };
async function load(slug: string) {
  if (!dbConfigured() || !/^[a-z0-9-]+$/.test(slug)) return null;
  const { data } = await db().from('pages').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  return data;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.seo_title || p.title, description: p.seo_description || undefined, alternates: { canonical: '/' + p.slug } } : { title: 'Page not found' };
}
export default async function CmsPage({ params }: P) {
  const p = await load((await params).slug);
  if (!p) notFound();
  return (
    <main className="wrap narrow prose">
      <h1 className="ph1">{p.title}</h1>
      <div dangerouslySetInnerHTML={{ __html: markdown(p.body) }} />
    </main>
  );
}
