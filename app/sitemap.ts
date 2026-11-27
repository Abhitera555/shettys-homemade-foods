import type { MetadataRoute } from 'next';
import { env, dbConfigured } from '@/lib/env';
import { getProducts } from '@/lib/catalog';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl || '';
  const fixed = ['', '/shop', '/gallery', '/contact', '/track'].map((p) => ({ url: base + p, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 }));
  if (!dbConfigured()) return fixed;
  const [products, pages] = await Promise.all([getProducts(), db().from('pages').select('slug,updated_at').eq('published', true)]);
  return [
    ...fixed,
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.created_at, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...(pages.data || []).map((p: any) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ];
}
