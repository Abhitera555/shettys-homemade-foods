import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';

/**
 * Read cache for the public shop (saves database time on Neon).
 * The first visitor after a change reads the database and fills the cache; everyone after that is
 * served from the cache until an admin changes that module again. Orders, payments, checkout prices,
 * coupons and delivery charges are never cached: they always read the database.
 */
export const MODULES = ['settings', 'catalog', 'gallery', 'testimonials', 'pages', 'banners'] as const;
export type Module = (typeof MODULES)[number];

/** Which cache each table feeds. Tables not listed (orders, payments, customers…) aren't cached. */
const TABLE_MODULE: Record<string, Module[]> = {
  settings: ['settings'],
  products: ['catalog'],
  product_variants: ['catalog'],
  categories: ['catalog'],
  gallery_albums: ['gallery'],
  gallery_items: ['gallery'],
  testimonials: ['testimonials'],
  pages: ['pages'],
  banners: ['banners'],
  // order stock changes alter "sold out" / "only a few left" on product pages
  'rpc:apply_order_stock': ['catalog'],
  'rpc:restore_order_stock': ['catalog'],
};

const tag = (m: Module) => `shf:${m}`;

/** Wrap a reader so its result is kept until the module is cleared. */
export function cached<A extends unknown[], R>(module: Module, key: string, fn: (...a: A) => Promise<R>) {
  return unstable_cache(fn, ['shf', module, key], { tags: [tag(module)], revalidate: false });
}

export function clear(...modules: Module[]) {
  for (const m of modules) { try { revalidateTag(tag(m)); } catch { /* outside a request: nothing to clear */ } }
}
export const clearAll = () => clear(...MODULES);

/** Called by the database layer after each write. */
export function clearForTable(target: string) {
  const ms = TABLE_MODULE[target];
  if (ms) clear(...ms);
}

/**
 * Runs a cached reader; if the database is unreachable, logs it and returns `fallback`.
 * The failure itself is never cached, so the next visitor tries the database again.
 */
export async function safe<T>(what: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try { return await fn(); } catch (e: any) { console.error(`[cache] ${what} failed:`, e?.message || e); return fallback; }
}
