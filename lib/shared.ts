/* Types and helpers safe to use in both server and browser code. */
export type Variant = { id: string; product_id: string; label: string; sku: string | null; price: number; mrp: number | null; stock: number; sort: number };
export type Category = { id: string; name: string; slug: string; description: string | null; image: string | null; sort: number; enabled: boolean; seo_title?: string; seo_description?: string };
export type Product = {
  id: string; name: string; slug: string; category_id: string | null; category?: Category | null;
  short_desc: string | null; description: string | null; ingredients: string | null; storage: string | null;
  best_before: string | null; shipping_info: string | null; tag: string | null; images: string[];
  status: string; featured: boolean; best_seller: boolean; new_arrival: boolean;
  seo_title: string | null; seo_description: string | null; sort: number; created_at: string; variants: Variant[];
};

/** The size shown on product cards: the first in stock, otherwise the first. */
export function cardVariant(p: Product): Variant {
  return p.variants.find((v) => v.stock > 0) || p.variants[0];
}
export const soldOut = (p: Product) => p.variants.every((v) => v.stock <= 0);
export const LOW_STOCK = 5;

