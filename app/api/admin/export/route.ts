import { adminApi, can } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
const cell = (v: any) => { const s = v == null ? '' : String(v); const safe = /^[=+\-@]/.test(s) ? "'" + s : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
const csv = (head: string[], rows: any[][]) => '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
const ist = (d: string) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

export async function GET(req: Request) {
  const a = await adminApi(); if (a instanceof Response) return a;
  const u = new URL(req.url); const kind = u.searchParams.get('kind') || '';
  const area: Record<string, string> = { orders: 'orders', customers: 'customers', subscribers: 'subscribers', enquiries: 'enquiries', products: 'products' };
  if (!area[kind] || !can(a, area[kind])) return new Response('Not allowed', { status: 403 });
  let out = '';
  const sb = db();
  if (kind === 'orders') {
    let q = sb.from('orders').select('*, items:order_items(name,variant,qty,price)').order('created_at', { ascending: false }).limit(5000);
    const from = u.searchParams.get('from'), to = u.searchParams.get('to');
    if (from) q = q.gte('created_at', new Date(from + 'T00:00:00+05:30').toISOString());
    if (to) q = q.lte('created_at', new Date(to + 'T23:59:59+05:30').toISOString());
    const { data } = await q;
    out = csv(['Order', 'Date', 'Status', 'Payment', 'Payment status', 'Customer', 'Phone', 'Email', 'Address', 'City', 'PIN', 'State', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Delivery', 'Total'],
      (data || []).map((o: any) => [o.number, ist(o.created_at), o.status, o.payment_method, o.payment_status, o.name, o.phone, o.email, [o.house, o.street, o.landmark].filter(Boolean).join(', '), o.city, o.pin, o.state,
        o.items.map((i: any) => `${i.name} (${i.variant}) x${i.qty}`).join('; '), o.subtotal, o.discount, o.coupon_code, o.delivery, o.total]));
  } else if (kind === 'customers') {
    const { data: cs } = await sb.from('customers').select('*').order('last_order_at', { ascending: false }).limit(10000);
    const { data: os } = await sb.from('orders').select('customer_id,total,status').limit(50000);
    out = csv(['Name', 'Phone', 'Email', 'Orders', 'Total spent', 'First seen', 'Last order'], (cs || []).map((c: any) => {
      const mine = (os || []).filter((o: any) => o.customer_id === c.id && !['cancelled', 'refunded', 'payment_pending'].includes(o.status));
      return [c.name, c.phone, c.email, mine.length, mine.reduce((n: number, o: any) => n + Number(o.total), 0), ist(c.created_at), c.last_order_at ? ist(c.last_order_at) : ''];
    }));
  } else if (kind === 'subscribers') {
    const { data } = await sb.from('newsletter_subscribers').select('*').order('created_at', { ascending: false });
    out = csv(['Email', 'Signed up'], (data || []).map((s: any) => [s.email, ist(s.created_at)]));
  } else if (kind === 'enquiries') {
    const { data } = await sb.from('enquiries').select('*').order('created_at', { ascending: false });
    out = csv(['Date', 'Name', 'Phone', 'Email', 'Subject', 'Message', 'Status'], (data || []).map((e: any) => [ist(e.created_at), e.name, e.phone, e.email, e.subject, e.message, e.status]));
  } else if (kind === 'products') {
    const { data } = await sb.from('products').select('name,slug,status, category:categories(name), variants:product_variants(label,sku,price,mrp,stock)').order('name');
    out = csv(['Product', 'Category', 'Status', 'Size', 'SKU', 'Price', 'MRP', 'Stock'], (data || []).flatMap((p: any) => p.variants.map((v: any) => [p.name, p.category?.name, p.status, v.label, v.sku, v.price, v.mrp, v.stock])));
  }
  const name = `shettys-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(out, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store' } });
}
