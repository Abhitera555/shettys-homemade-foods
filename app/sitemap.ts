import type { MetadataRoute } from 'next';
import { env, dbConfigured } from '@/lib/env';
import { getProducts, getPublishedPages } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl || '';
  const fixed = ['', '/shop', '/gallery', '/contact', '/track'].map((p) => ({ url: base + p, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 }));
  if (!dbConfigured()) return fixed;
  const [products, pages] = await Promise.all([getProducts(), getPublishedPages()]);
  return [
    ...fixed,
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.created_at, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...pages.map((p: any) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ];
}
