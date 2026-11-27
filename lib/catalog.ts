import 'server-only';
import { cache } from 'react';
import { db } from './db';
import { dbConfigured } from './env';

import type { Product, Category, Variant } from './shared';
export type { Product, Category, Variant } from './shared';
export { cardVariant, soldOut, LOW_STOCK } from './shared';

const SELECT = '*, category:categories(id,name,slug,enabled,image,description,sort), variants:product_variants(*)';

function tidy(p: any): Product {
  const variants = (p.variants || []).map((v: any) => ({ ...v, price: Number(v.price), mrp: v.mrp == null ? null : Number(v.mrp) }))
    .sort((a: Variant, b: Variant) => a.sort - b.sort || a.price - b.price);
  return { ...p, images: p.images?.length ? p.images : ['/img/logo.webp'], variants };
}

/** Published products in visible categories. */
export const getProducts = cache(async (): Promise<Product[]> => {
  if (!dbConfigured()) return [];
  const { data, error } = await db().from('products').select(SELECT).eq('status', 'published').order('sort').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(tidy).filter((p) => !p.category || p.category.enabled !== false).filter((p) => p.variants.length);
});

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (!dbConfigured()) return null;
  const { data } = await db().from('products').select(SELECT).eq('slug', slug).eq('status', 'published').maybeSingle();
  return data ? tidy(data) : null;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!dbConfigured()) return [];
  const { data } = await db().from('categories').select('*').eq('enabled', true).order('sort').order('name');
  return (data || []) as Category[];
});

export const getGallery = cache(async (homeOnly = false) => {
  if (!dbConfigured()) return [];
  let q = db().from('gallery_items').select('*, album:gallery_albums(name,slug,enabled)').eq('published', true).order('sort').order('created_at');
  if (homeOnly) q = q.eq('on_home', true);
  const { data } = await q;
  return (data || []).filter((g: any) => !g.album || g.album.enabled !== false);
});

export const getTestimonials = cache(async () => {
  if (!dbConfigured()) return [];
  const { data } = await db().from('testimonials').select('*').eq('published', true).order('sort').order('created_at', { ascending: false });
  return data || [];
});

export const getFooterPages = cache(async () => {
  if (!dbConfigured()) return [];
  const { data } = await db().from('pages').select('slug,title').eq('published', true).eq('in_footer', true).order('sort');
  return data || [];
});

export const getBanners = cache(async (placement = 'home_hero') => {
  if (!dbConfigured()) return [];
  const now = new Date().toISOString();
  const { data } = await db().from('banners').select('*').eq('placement', placement).eq('enabled', true).order('sort');
  return (data || []).filter((b: any) => (!b.starts_at || b.starts_at <= now) && (!b.ends_at || b.ends_at >= now));
});
