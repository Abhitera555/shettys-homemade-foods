import 'server-only';
import { cache } from 'react';
import { db } from './db';
import { dbConfigured } from './env';
import { cached, safe } from './cache';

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
// Everything below is read through the cache (see lib/cache.ts). Errors are thrown, not cached.
const allProducts = cached('catalog', 'products', async (): Promise<Product[]> => {
  const { data, error } = await db().from('products').select(SELECT).eq('status', 'published').order('sort').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(tidy).filter((p) => !p.category || p.category.enabled !== false).filter((p) => p.variants.length);
});

/** Published products in visible categories. */
export const getProducts = cache(async (): Promise<Product[]> => (dbConfigured() ? safe('products', () => allProducts(), [] as Product[]) : []));

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (!dbConfigured()) return null;
  return (await getProducts()).find((p) => p.slug === slug) || null;
});

const allCategories = cached('catalog', 'categories', async (): Promise<Category[]> => {
  const { data, error } = await db().from('categories').select('*').eq('enabled', true).order('sort').order('name');
  if (error) throw new Error(error.message);
  return (data || []) as Category[];
});
export const getCategories = cache(async (): Promise<Category[]> => (dbConfigured() ? safe('categories', () => allCategories(), [] as Category[]) : []));

const allGallery = cached('gallery', 'items', async () => {
  const { data, error } = await db().from('gallery_items').select('*, album:gallery_albums(name,slug,enabled)').eq('published', true).order('sort').order('created_at');
  if (error) throw new Error(error.message);
  return (data || []).filter((g: any) => !g.album || g.album.enabled !== false);
});
export const getGallery = cache(async (homeOnly = false) => {
  if (!dbConfigured()) return [];
  const all: any[] = await safe('gallery', () => allGallery(), [] as any[]);
  return homeOnly ? all.filter((g: any) => g.on_home) : all;
});

const allTestimonials = cached('testimonials', 'published', async () => {
  const { data, error } = await db().from('testimonials').select('*').eq('published', true).order('sort').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
});
export const getTestimonials = cache(async () => (dbConfigured() ? safe('testimonials', () => allTestimonials(), [] as any[]) : []));

const footerPages = cached('pages', 'footer', async () => {
  const { data, error } = await db().from('pages').select('slug,title').eq('published', true).eq('in_footer', true).order('sort');
  if (error) throw new Error(error.message);
  return data || [];
});
export const getFooterPages = cache(async () => (dbConfigured() ? safe('footer pages', () => footerPages(), [] as any[]) : []));

const pageBySlug = cached('pages', 'page', async (slug: string) => {
  const { data, error } = await db().from('pages').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  if (error) throw new Error(error.message);
  return data || null;
});
export const getPage = cache(async (slug: string) => (dbConfigured() ? safe('page', () => pageBySlug(slug), null as any) : null));

const publishedPages = cached('pages', 'sitemap', async () => {
  const { data, error } = await db().from('pages').select('slug,updated_at').eq('published', true);
  if (error) throw new Error(error.message);
  return data || [];
});
export const getPublishedPages = cache(async () => (dbConfigured() ? safe('pages', () => publishedPages(), [] as any[]) : []));

const bannersFor = cached('banners', 'placement', async (placement: string) => {
  const { data, error } = await db().from('banners').select('*').eq('placement', placement).eq('enabled', true).order('sort');
  if (error) throw new Error(error.message);
  return data || [];
});
/** Start/end dates are checked on every request, so scheduled banners switch on time. */
export const getBanners = cache(async (placement = 'home_hero') => {
  if (!dbConfigured()) return [];
  const now = new Date().toISOString();
  return (await safe('banners', () => bannersFor(placement), [] as any[])).filter((b: any) => (!b.starts_at || b.starts_at <= now) && (!b.ends_at || b.ends_at >= now));
});
