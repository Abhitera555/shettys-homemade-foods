import 'server-only';
import { db } from './db';
import { getSettings } from './settings';

export type CartIn = { variant_id: string; qty: number }[];
export type QuoteLine = { product_id: string; variant_id: string; name: string; slug: string; image: string; variant: string; sku: string | null; price: number; mrp: number | null; qty: number; stock: number; total: number; category_id: string | null };
export type Quote = {
  lines: QuoteLine[];
  problems: { variant_id: string; message: string }[];
  subtotal: number; discount: number; delivery: number; total: number;
  coupon: { code: string; applied: boolean; message: string } | null;
  delivery_info: { pin: string | null; blocked: boolean; message: string; eta: string; cod: boolean; free_above: number };
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Prices, stock, coupon and delivery are always worked out here on the server, never trusted from the browser. */
export async function quote(items: CartIn, opts: { coupon?: string; pin?: string } = {}): Promise<Quote> {
  const s = await getSettings();
  const want = new Map<string, number>();
  for (const it of items || []) {
    if (!it || typeof it.variant_id !== 'string') continue;
    const q = Math.max(1, Math.min(20, Math.floor(Number(it.qty) || 1)));
    want.set(it.variant_id, Math.min(20, (want.get(it.variant_id) || 0) + q));
  }
  const ids = [...want.keys()].filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const lines: QuoteLine[] = [];
  const problems: Quote['problems'] = [];
  if (ids.length) {
    const { data, error } = await db().from('product_variants')
      .select('id,label,sku,price,mrp,stock, product:products(id,name,slug,images,status,category_id)').in('id', ids);
    if (error) throw new Error(error.message);
    for (const id of ids) {
      const v: any = (data || []).find((x: any) => x.id === id);
      if (!v || !v.product || v.product.status !== 'published') { problems.push({ variant_id: id, message: 'This item is no longer available and was removed.' }); continue; }
      const qty = want.get(id)!;
      if (v.stock <= 0) problems.push({ variant_id: id, message: `${v.product.name} (${v.label}) is sold out.` });
      else if (v.stock < qty) problems.push({ variant_id: id, message: `Only ${v.stock} of ${v.product.name} (${v.label}) left.` });
      lines.push({ product_id: v.product.id, variant_id: id, name: v.product.name, slug: v.product.slug, image: v.product.images?.[0] || '/img/logo.webp',
        variant: v.label, sku: v.sku, price: Number(v.price), mrp: v.mrp == null ? null : Number(v.mrp), qty, stock: v.stock, total: r2(Number(v.price) * qty), category_id: v.product.category_id });
    }
  }
  const subtotal = r2(lines.reduce((n, l) => n + l.total, 0));

  // coupon
  let discount = 0;
  let coupon: Quote['coupon'] = null;
  const code = String(opts.coupon || '').trim().toUpperCase();
  if (code) {
    const { data: c } = await db().from('coupons').select('*').ilike('code', code).maybeSingle();
    const now = Date.now();
    let msg = '';
    if (!c || !c.enabled) msg = `“${code}” isn’t a valid code.`;
    else if (c.starts_at && new Date(c.starts_at).getTime() > now) msg = `“${code}” isn’t active yet.`;
    else if (c.expires_at && new Date(c.expires_at).getTime() < now) msg = `“${code}” has expired.`;
    else if (c.usage_limit != null && c.used_count >= c.usage_limit) msg = `“${code}” has been fully used.`;
    else if (subtotal < Number(c.min_order || 0)) msg = `Add ₹${Math.ceil(Number(c.min_order) - subtotal)} more to use “${code}”.`;
    if (!msg && c) {
      const restricted = (c.product_ids?.length || 0) + (c.category_ids?.length || 0) > 0;
      const eligible = restricted
        ? lines.filter((l) => c.product_ids?.includes(l.product_id) || (l.category_id && c.category_ids?.includes(l.category_id))).reduce((n, l) => n + l.total, 0)
        : subtotal;
      if (eligible <= 0) msg = `“${code}” doesn’t apply to the items in your cart.`;
      else {
        discount = c.kind === 'percent' ? eligible * Number(c.value) / 100 : Math.min(Number(c.value), eligible);
        if (c.max_discount != null) discount = Math.min(discount, Number(c.max_discount));
        discount = Math.round(discount);
        msg = c.kind === 'percent' ? `${c.code} applied: ${Number(c.value)}% off` : `${c.code} applied: ₹${Number(c.value)} off`;
      }
    }
    coupon = { code, applied: discount > 0, message: msg };
  }

  // delivery
  const sh = s.shipping;
  const pin = String(opts.pin || '').trim() || null;
  let fee = Number(sh.fee) || 0, eta = sh.default_eta, cod = !!sh.cod_enabled, blocked = false, message = '';
  if (pin) {
    const { data: rules } = await db().from('delivery_rules').select('*').eq('enabled', true);
    const match = (rules || []).filter((r: any) => pin.startsWith(String(r.pin_prefix).trim())).sort((a: any, b: any) => String(b.pin_prefix).length - String(a.pin_prefix).length)[0];
    if (match) {
      if (match.blocked) { blocked = true; message = `Sorry, we don’t deliver to ${pin} yet.`; }
      if (match.fee != null) fee = Number(match.fee);
      if (match.eta) eta = match.eta;
      cod = cod && match.cod;
    } else if (!sh.deliver_everywhere) { blocked = true; message = `Sorry, we don’t deliver to ${pin} yet. Message us on WhatsApp and we’ll try to help.`; }
  }
  const afterDisc = subtotal - discount;
  const freeAbove = Number(sh.free_above) || 0;
  let delivery = subtotal === 0 ? 0 : fee;
  if (freeAbove > 0 && afterDisc >= freeAbove) delivery = 0;
  const total = r2(Math.max(0, afterDisc + delivery));
  if (cod && Number(sh.cod_max) > 0 && total > Number(sh.cod_max)) cod = false;
  if (!message) message = delivery === 0 ? 'Free delivery' : freeAbove > 0 ? `Add ₹${Math.ceil(freeAbove - afterDisc)} more for free delivery.` : '';
  return { lines, problems, subtotal, discount, delivery, total, coupon, delivery_info: { pin, blocked, message, eta, cod, free_above: freeAbove } };
}
