import 'server-only';
import { db } from './db';
import { getSettings, type Settings } from './settings';
import { env } from './env';

/** Invoice numbers look like SHF/26-27/0001 and restart every financial year (April–March). */
export const INVOICE_PREFIX = 'SHF';

export type InvoiceLine = {
  name: string; variant: string; qty: number; price: number; total: number;
  hsn?: string; rate?: number; taxable?: number; tax?: number;
};
export type InvoiceData = {
  kind: 'invoice' | 'tax_invoice';
  title: string;
  issued_at: string;
  seller: { name: string; legal_name: string; address: string; phone: string; email: string; fssai: string; gst: string; state: string; logo: string; site: string };
  buyer: { name: string; phone: string; email: string; lines: string[]; state: string; pin: string };
  order: { number: string; date: string };
  items: InvoiceLine[];
  subtotal: number; discount: number; coupon: string | null; delivery: number; total: number; words: string;
  gst: null | { intra: boolean; rows: { rate: number; taxable: number; cgst: number; sgst: number; igst: number }[]; taxable: number; tax: number; delivery_rate: number };
  payment: { method: string; label: string };
  notes: string[];
};

/** Orders that get an invoice: cash on delivery as soon as placed; online / UPI once the payment is confirmed. */
export function invoiceDue(o: { status: string; payment_method: string; payment_status: string }) {
  if (o.status === 'cancelled' && !['paid', 'refunded', 'partially_refunded'].includes(o.payment_status)) return false;
  if (o.payment_method === 'cod') return true;
  return ['paid', 'refunded', 'partially_refunded'].includes(o.payment_status);
}

/** Indian financial year label for a date, e.g. 26-27 for 1 Apr 2026 – 31 Mar 2027 (IST). */
export function fyOf(d: Date) {
  const ist = new Date(d.getTime() + 330 * 60000);
  const y = ist.getUTCFullYear(), start = ist.getUTCMonth() >= 3 ? y : y - 1;
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Amount in words, Indian system (lakh, crore): 1448.5 → "Rupees One Thousand Four Hundred Forty-Eight and Fifty Paise only". */
export function rupeesInWords(amount: number) {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n: number) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : ''));
  const three = (n: number) => [n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' : '', two(n % 100)].filter(Boolean).join(' ');
  const words = (n: number): string => {
    if (n === 0) return 'Zero';
    const parts: string[] = [];
    const crore = Math.floor(n / 1e7); n %= 1e7;
    const lakh = Math.floor(n / 1e5); n %= 1e5;
    const thousand = Math.floor(n / 1000); n %= 1000;
    if (crore) parts.push(words(crore) + ' Crore');
    if (lakh) parts.push(two(lakh) + ' Lakh');
    if (thousand) parts.push(two(thousand) + ' Thousand');
    if (n) parts.push(three(n));
    return parts.join(' ');
  };
  const total = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(total / 100), paise = total % 100;
  return `Rupees ${words(rupees)}${paise ? ` and ${two(paise)} Paise` : ''} only`;
}

const METHOD: Record<string, string> = { cod: 'Cash on delivery', upi: 'UPI (PhonePe / Google Pay)', razorpay: 'Online payment (Razorpay)' };

/**
 * Builds the frozen invoice from the order and today's settings.
 * GST lines appear only when a GSTIN is set in Admin → General settings; prices on the site include GST.
 */
export function buildInvoice(o: any, products: Record<string, { hsn: string | null; gst_rate: number | null }>, s: Settings, issuedAt: Date): InvoiceData {
  const b = s.business as any;
  const gstOn = !!String(b.gst || '').trim();
  const sellerState = String(b.state || 'Karnataka');
  const intra = String(o.state || '').trim().toLowerCase() === sellerState.trim().toLowerCase();
  const items: InvoiceLine[] = (o.items || []).map((x: any) => {
    const p = products[x.product_id] || { hsn: null, gst_rate: null };
    const line: InvoiceLine = { name: x.name, variant: x.variant, qty: Number(x.qty), price: Number(x.price), total: Number(x.total) };
    if (gstOn) {
      line.hsn = p.hsn || '';
      line.rate = Number(p.gst_rate || 0);
    }
    return line;
  });
  const subtotal = Number(o.subtotal), discount = Number(o.discount || 0), delivery = Number(o.delivery || 0), total = Number(o.total);

  let gst: InvoiceData['gst'] = null;
  if (gstOn) {
    // Discount is spread across items in proportion to their value; delivery takes the highest item rate
    // (it follows the main goods in a composite supply). Please have your CA confirm the rates.
    const share = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const byRate = new Map<number, number>();
    for (const l of items) {
      const gross = l.total * share, rate = l.rate || 0;
      l.taxable = r2(gross / (1 + rate / 100));
      l.tax = r2(gross - l.taxable);
      byRate.set(rate, (byRate.get(rate) || 0) + gross);
    }
    const deliveryRate = Math.max(0, ...items.map((l) => l.rate || 0));
    if (delivery > 0) byRate.set(deliveryRate, (byRate.get(deliveryRate) || 0) + delivery);
    const rows = [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([rate, gross]) => {
      const taxable = r2(gross / (1 + rate / 100)), tax = r2(gross - taxable);
      return intra ? { rate, taxable, cgst: r2(tax / 2), sgst: r2(tax - r2(tax / 2)), igst: 0 } : { rate, taxable, cgst: 0, sgst: 0, igst: tax };
    });
    gst = { intra, rows, taxable: r2(rows.reduce((n, r) => n + r.taxable, 0)), tax: r2(rows.reduce((n, r) => n + r.cgst + r.sgst + r.igst, 0)), delivery_rate: deliveryRate };
  }

  const site = (env.siteUrl || 'https://shettys-homemade-foods.vercel.app').replace(/\/$/, '');
  return {
    kind: gstOn ? 'tax_invoice' : 'invoice',
    title: gstOn ? 'Tax Invoice' : 'Invoice',
    issued_at: issuedAt.toISOString(),
    seller: {
      name: b.name, legal_name: b.legal_name || '', address: b.address || '', phone: b.phone || '', email: b.email || '',
      fssai: b.fssai || '', gst: b.gst || '', state: sellerState, logo: b.logo || '/img/logo.webp', site,
    },
    buyer: {
      name: o.name, phone: o.phone, email: o.email || '',
      lines: [[o.house, o.street].filter(Boolean).join(', '), o.landmark ? `Near ${o.landmark}` : '', `${o.city} ${o.pin}`.trim()].filter(Boolean),
      state: o.state || '', pin: o.pin || '',
    },
    order: { number: o.number, date: o.created_at },
    items, subtotal, discount, coupon: o.coupon_code || null, delivery, total, words: rupeesInWords(total), gst,
    payment: { method: o.payment_method, label: METHOD[o.payment_method] || o.payment_method },
    notes: [
      ...(gstOn ? ['Prices include GST.'] : []),
      'This is a computer-generated invoice and does not need a signature.',
    ],
  };
}

/** Issues the order's invoice if it's due and doesn't exist yet. Safe to call repeatedly. Returns the invoice number or null. */
export async function ensureInvoice(orderId: string): Promise<string | null> {
  const sb = db();
  const { data: existing } = await sb.from('invoices').select('number').eq('order_id', orderId).maybeSingle();
  if (existing) return existing.number;
  const { data: o } = await sb.from('orders').select('*, items:order_items(*)').eq('id', orderId).maybeSingle();
  if (!o || !invoiceDue(o)) return null;
  const s = await getSettings();
  const ids = [...new Set((o.items || []).map((x: any) => x.product_id).filter(Boolean))] as string[];
  const products: Record<string, any> = {};
  if (ids.length) {
    const { data } = await sb.from('products').select('id,hsn,gst_rate').in('id', ids);
    for (const p of data || []) products[p.id] = p;
  }
  // Paid orders are invoiced on the payment date; cash on delivery on the order date.
  const when = o.payment_method === 'cod' ? new Date(o.created_at) : new Date();
  const data = buildInvoice(o, products, s, when);
  const { data: num, error } = await sb.rpc('issue_invoice', { p_order: orderId, p_fy: fyOf(when), p_prefix: INVOICE_PREFIX, p_data: JSON.stringify(data) });
  if (error) { console.error('[invoice] issue failed', orderId, error.message); return null; }
  return num as string;
}

/** Never lets an invoice problem break an order or payment. */
export async function ensureInvoiceQuietly(orderId: string) {
  try { return await ensureInvoice(orderId); } catch (e: any) { console.error('[invoice]', e?.message || e); return null; }
}

/** Loads an order's invoice for its customer (with the order's secret token) or for a signed-in admin. */
export async function loadInvoice(orderNumber: string, opts: { token?: string; admin?: boolean }) {
  const sb = db();
  const { data: o } = await sb.from('orders').select('id,number,token,status,payment_method,payment_status,upi_ref').eq('number', orderNumber).maybeSingle();
  if (!o || (!opts.admin && o.token !== opts.token)) return null;
  await ensureInvoiceQuietly(o.id);
  const { data: inv } = await sb.from('invoices').select('number,kind,issued_at,data').eq('order_id', o.id).maybeSingle();
  if (!inv) return { order: o, invoice: null as null };
  const { data: pays } = await sb.from('payment_transactions').select('provider,provider_payment_id,kind,status').eq('order_id', o.id);
  const ref = (pays || []).find((p: any) => p.kind === 'payment' && p.provider_payment_id && ['captured', 'authorized'].includes(p.status))?.provider_payment_id || o.upi_ref || null;
  return { order: o, invoice: { number: inv.number as string, data: (typeof inv.data === 'string' ? JSON.parse(inv.data) : inv.data) as InvoiceData }, ref };
}

/** Links customers can open: the invoice page and its PDF. */
export function invoiceLinks(o: { number: string; token: string }) {
  const site = (env.siteUrl || '').replace(/\/$/, '');
  const q = `t=${encodeURIComponent(o.token)}`;
  return { page: `${site}/order/${o.number}/invoice?${q}`, pdf: `${site}/api/invoice/${o.number}?${q}`, download: `${site}/api/invoice/${o.number}?${q}&dl=1` };
}
