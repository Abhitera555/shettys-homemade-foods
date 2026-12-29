import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { slugify } from '@/lib/format';

export const dynamic = 'force-dynamic';
const S = (v: any, n = 300) => (v == null || v === '' ? null : String(v).slice(0, n));

export const GET = handle(async (req) => {
  const a = await adminApi('products'); if (a instanceof Response) return a;
  const u = new URL(req.url);
  if (u.searchParams.get('lite')) {
    const { data } = await db().from('products').select('id,name').order('name');
    return ok({ products: data || [] });
  }
  const id = u.searchParams.get('id');
  if (id) {
    const { data } = await db().from('products').select('*, variants:product_variants(*)').eq('id', id).maybeSingle();
    if (!data) return fail('Product not found.', 404);
    data.variants = (data.variants || []).sort((x: any, y: any) => x.sort - y.sort);
    return ok({ product: data });
  }
  const { data, error } = await db().from('products').select('id,name,slug,status,images,best_seller,featured,new_arrival,sort,created_at, category:categories(name), variants:product_variants(id,label,price,stock,sku)').order('sort').order('created_at', { ascending: false });
  if (error) return fail(error.message, 500);
  return ok({ products: data });
});

export const POST = handle(async (req) => {
  const a = await adminApi('products'); if (a instanceof Response) return a;
  const u = new URL(req.url);
  const b = await body(req);
  const sb = db();

  if (u.searchParams.get('action') === 'duplicate') {
    const { data: p } = await sb.from('products').select('*, variants:product_variants(*)').eq('id', b.id).single();
    if (!p) return fail('Product not found.', 404);
    const { id, created_at, updated_at, variants, ...rest } = p;
    let slug = slugify(p.slug + '-copy'), k = 2;
    while ((await sb.from('products').select('id').eq('slug', slug).maybeSingle()).data) slug = slugify(p.slug + '-copy-' + k++);
    const { data: np, error } = await sb.from('products').insert({ ...rest, name: p.name + ' (copy)', slug, status: 'draft' }).select('id').single();
    if (error) return fail(error.message);
    if (variants?.length) await sb.from('product_variants').insert(variants.map(({ id: _i, product_id: _p, sku, ...v }: any) => ({ ...v, sku: null, product_id: np.id })));
    return ok({ id: np.id });
  }

  const p = b.product || {}, vs: any[] = Array.isArray(b.variants) ? b.variants : [];
  const fields: Record<string, string> = {}, vErr: Record<string, Record<string, string>> = {};
  const name = String(p.name || '').trim();
  if (!name) fields.name = 'Enter a product name.';
  if (!String(p.short_desc || '').trim()) fields.short_desc = 'Add a one-line description for product cards.';
  const images = (Array.isArray(p.images) ? p.images : []).filter((x: any) => typeof x === 'string' && /^(https?:\/\/|\/)/.test(x)).slice(0, 12);
  if (!images.length) fields.images = 'Add at least one photo.';
  if (!vs.length) fields.variants = 'Add at least one size.';
  const clean = vs.map((v, i) => {
    const e: Record<string, string> = {};
    const price = Number(String(v.price ?? '').replace(/[^\d.]/g, ''));
    const mrpRaw = String(v.mrp ?? '').trim(), mrp = mrpRaw === '' ? null : Number(mrpRaw.replace(/[^\d.]/g, ''));
    const stock = Math.floor(Number(String(v.stock ?? '').replace(/[^\d]/g, '')));
    if (!String(v.label || '').trim()) e.label = 'Enter a size, like 250 g.';
    if (!(price > 0)) e.price = 'Enter a price above ₹0.';
    if (mrp !== null && !(mrp >= price)) e.mrp = 'MRP must be at least the price.';
    if (!Number.isFinite(stock) || stock < 0) e.stock = 'Enter stock as 0 or more.';
    if (Object.keys(e).length) vErr[i] = e;
    return { id: v.id || undefined, label: String(v.label || '').trim().slice(0, 40), sku: S(String(v.sku || '').trim().toUpperCase(), 60), price, mrp, stock: Number.isFinite(stock) ? stock : 0, sort: i };
  });
  const skus = clean.map((v) => v.sku).filter(Boolean);
  if (new Set(skus).size !== skus.length) fields.variants = 'Each size needs a different SKU.';
  if (Object.keys(fields).length || Object.keys(vErr).length) return fail('Please fix the highlighted fields.', 422, { fields, variants: vErr });

  const row = {
    name: name.slice(0, 160), slug: slugify(p.slug || name).slice(0, 90), category_id: p.category_id || null,
    short_desc: S(p.short_desc, 300), description: S(p.description, 8000), ingredients: S(p.ingredients, 2000), storage: S(p.storage, 1000),
    best_before: S(p.best_before, 300), shipping_info: S(p.shipping_info, 1000), tag: S(p.tag, 40), images,
    status: p.status === 'draft' ? 'draft' : 'published', featured: !!p.featured, best_seller: !!p.best_seller, new_arrival: !!p.new_arrival,
    seo_title: S(p.seo_title, 160), seo_description: S(p.seo_description, 320), updated_at: new Date().toISOString(),
    hsn: String(p.hsn || '').replace(/[^0-9]/g, '').slice(0, 8) || null,
    gst_rate: [0, 5, 12, 18, 28].includes(Number(p.gst_rate)) && p.gst_rate !== null && p.gst_rate !== '' ? Number(p.gst_rate) : null,
  };
  const res = p.id ? await sb.from('products').update(row).eq('id', p.id).select('id').single() : await sb.from('products').insert(row).select('id').single();
  if (res.error) {
    if (/duplicate key.*slug/i.test(res.error.message)) return fail('Please fix the highlighted fields.', 422, { fields: { slug: 'Another product already uses this web address.' } });
    return fail(res.error.message);
  }
  const pid = res.data.id;
  const { data: old } = await sb.from('product_variants').select('id').eq('product_id', pid);
  const keep = clean.filter((v) => v.id).map((v) => v.id);
  const gone = (old || []).map((x: any) => x.id).filter((x: string) => !keep.includes(x));
  if (gone.length) await sb.from('product_variants').delete().in('id', gone);
  for (const v of clean) {
    const { id, ...vals } = v;
    const r = id ? await sb.from('product_variants').update(vals).eq('id', id).eq('product_id', pid) : await sb.from('product_variants').insert({ ...vals, product_id: pid });
    if (r.error) return fail(/sku/i.test(r.error.message) ? `SKU ${v.sku} is already used by another product.` : r.error.message, 422);
  }
  return ok({ id: pid, slug: row.slug });
});

export const DELETE = handle(async (req) => {
  const a = await adminApi('products'); if (a instanceof Response) return a;
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail('Missing id.');
  const { error } = await db().from('products').delete().eq('id', id);
  if (error) return fail(error.message);
  return ok({ ok: true });
});
