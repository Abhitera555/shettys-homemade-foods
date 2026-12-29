import 'server-only';
import { db } from './db';
import { quote, CartIn } from './pricing';
import { createRzpOrder } from './razorpay';
import { env, razorpayConfigured } from './env';
import { getSettings } from './settings';
import { phoneOk, phone10, pinOk, emailOk } from './format';
import { upiReady } from './upi';
import { ensureInvoiceQuietly } from './invoice';

export type CheckoutInput = {
  items: CartIn;
  coupon?: string;
  method: 'razorpay' | 'cod' | 'upi';
  idem_key: string;
  customer: { name: string; phone: string; email?: string; house: string; street: string; landmark?: string; city: string; state: string; pin: string; instructions?: string };
};

export class CheckoutError extends Error {
  constructor(message: string, public status = 400, public extra: any = {}) { super(message); }
}

const clean = (s: any, max = 200) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export function validateCustomer(c: any) {
  const e: Record<string, string> = {};
  if (!clean(c?.name)) e.name = 'Enter your full name.';
  if (!phoneOk(c?.phone)) e.phone = 'Enter a 10-digit Indian mobile number.';
  if (c?.email && !emailOk(c.email)) e.email = 'Enter a valid email, like name@example.com.';
  if (!clean(c?.house)) e.house = 'Enter your house or flat number.';
  if (!clean(c?.street)) e.street = 'Enter your street and area.';
  if (!clean(c?.city)) e.city = 'Enter your city.';
  if (!clean(c?.state)) e.state = 'Enter your state.';
  if (!pinOk(c?.pin)) e.pin = 'PIN code has 6 digits.';
  return e;
}

export async function logEvent(orderId: string, status: string | null, note: string, actor = 'system') {
  await db().from('order_events').insert({ order_id: orderId, status, note, actor });
}

export async function createOrder(input: CheckoutInput) {
  const sb = db();
  const s = await getSettings();
  const idem = clean(input.idem_key, 80);
  if (!idem) throw new CheckoutError('Missing checkout reference. Refresh the page and try again.');

  // Same checkout submitted twice (double tap, retry): hand back the order we already made.
  const { data: existing } = await sb.from('orders').select('id,number,token,total,payment_method,payment_status,razorpay_order_id,name,phone,email').eq('idem_key', idem).maybeSingle();
  if (existing) return publicResult(existing);

  const errs = validateCustomer(input.customer);
  if (Object.keys(errs).length) throw new CheckoutError('Please check your delivery details.', 422, { fields: errs });

  const method = input.method === 'cod' ? 'cod' : input.method === 'upi' ? 'upi' : 'razorpay';
  if (method === 'razorpay' && (!razorpayConfigured() || !s.payments.razorpay_enabled)) throw new CheckoutError('Online payment isn’t available right now. Choose another way to pay, or order on WhatsApp.');
  if (method === 'upi' && !upiReady(s)) throw new CheckoutError('PhonePe / Google Pay payment isn’t available right now. Choose another way to pay.');

  const c = input.customer;
  const q = await quote(input.items, { coupon: input.coupon, pin: c.pin });
  if (!q.lines.length) throw new CheckoutError('Your cart is empty.');
  if (q.problems.length) throw new CheckoutError('Some items in your cart changed. Please review your cart.', 409, { problems: q.problems });
  if (q.delivery_info.blocked) throw new CheckoutError(q.delivery_info.message, 422, { fields: { pin: q.delivery_info.message } });
  if (method === 'cod' && !q.delivery_info.cod) throw new CheckoutError('Cash on delivery isn’t available for this order. Please pay online.');
  if (input.coupon && q.coupon && !q.coupon.applied) throw new CheckoutError(q.coupon.message, 422, { coupon: q.coupon });

  // customer record (by phone) + address book
  const ph = phone10(c.phone);
  const { data: cust } = await sb.from('customers').upsert(
    { phone: ph, name: clean(c.name, 120), email: clean(c.email, 160) || null, last_order_at: new Date().toISOString() },
    { onConflict: 'phone' }).select('id').single();
  if (cust) {
    const { data: addr } = await sb.from('customer_addresses').select('id').eq('customer_id', cust.id).eq('pin', clean(c.pin, 6)).eq('house', clean(c.house)).maybeSingle();
    if (!addr) await sb.from('customer_addresses').insert({ customer_id: cust.id, house: clean(c.house), street: clean(c.street), landmark: clean(c.landmark) || null, city: clean(c.city, 80), state: clean(c.state, 80), pin: clean(c.pin, 6) });
  }

  const { data: order, error } = await sb.from('orders').insert({
    idem_key: idem, customer_id: cust?.id || null,
    name: clean(c.name, 120), phone: ph, email: clean(c.email, 160) || null,
    house: clean(c.house), street: clean(c.street), landmark: clean(c.landmark) || null, city: clean(c.city, 80), state: clean(c.state, 80), pin: clean(c.pin, 6),
    instructions: clean(c.instructions, 500) || null,
    subtotal: q.subtotal, discount: q.discount, delivery: q.delivery, total: q.total,
    coupon_code: q.coupon?.applied ? q.coupon.code : null,
    payment_method: method,
    payment_status: method === 'cod' ? 'cod_due' : 'pending',
    status: method === 'cod' ? 'order_placed' : 'payment_pending',
  }).select('id,number,token,total,payment_method,payment_status,razorpay_order_id,name,phone,email').single();
  if (error) {
    if (String(error.message).includes('idem_key')) {
      const { data: again } = await sb.from('orders').select('id,number,token,total,payment_method,payment_status,razorpay_order_id,name,phone,email').eq('idem_key', idem).single();
      return publicResult(again);
    }
    throw new Error(error.message);
  }
  const { error: ie } = await sb.from('order_items').insert(q.lines.map((l) => ({
    order_id: order.id, product_id: l.product_id, variant_id: l.variant_id, name: l.name, variant: l.variant, sku: l.sku, price: l.price, qty: l.qty, total: l.total,
  })));
  if (ie) throw new Error(ie.message);

  if (method === 'upi') {
    // Stock is held for this order while the shop checks the payment; cancelling the order releases it.
    await sb.rpc('apply_order_stock', { p_order: order.id });
    await logEvent(order.id, 'payment_pending', 'Order placed. Waiting for the customer to pay by UPI (PhonePe / Google Pay).', 'customer');
    return publicResult(order);
  }

  if (method === 'cod') {
    await sb.rpc('apply_order_stock', { p_order: order.id });
    await logEvent(order.id, 'order_placed', 'Order placed with cash on delivery.', 'customer');
    await ensureInvoiceQuietly(order.id);
    return publicResult(order);
  }

  await logEvent(order.id, 'payment_pending', 'Order created. Waiting for online payment.', 'customer');
  const rz = await createRzpOrder(Math.round(q.total * 100), order.number, { order_number: order.number, order_id: order.id });
  await sb.from('orders').update({ razorpay_order_id: rz.id }).eq('id', order.id);
  return publicResult({ ...order, razorpay_order_id: rz.id });
}

function publicResult(o: any) {
  return {
    order: { id: o.id, number: o.number, token: o.token, total: Number(o.total), method: o.payment_method, payment_status: o.payment_status },
    razorpay: o.payment_method === 'razorpay' && o.payment_status !== 'paid' && o.razorpay_order_id
      ? { key: env.razorpayKeyId, order_id: o.razorpay_order_id, amount: Math.round(Number(o.total) * 100), name: o.name, phone: o.phone, email: o.email || '' }
      : null,
  };
}

/** Marks an online order paid. Safe to call more than once (checkout callback and webhook both do). */
export async function confirmPaid(orderId: string, p: { id: string; order_id: string; amount: number; method?: string; status?: string; raw?: any }, actor: string) {
  const sb = db();
  const { data: o } = await sb.from('orders').select('id,total,payment_status,status').eq('id', orderId).single();
  if (!o) return false;
  await sb.from('payment_transactions').upsert({
    order_id: orderId, kind: 'payment', dedupe_key: 'pay:' + p.id, provider_payment_id: p.id, provider_order_id: p.order_id, amount: p.amount / 100,
    status: p.status || 'captured', method: p.method || null, raw: p.raw || null,
  }, { onConflict: 'dedupe_key', ignoreDuplicates: true });
  if (Math.round(Number(o.total) * 100) !== Math.round(p.amount)) {
    await logEvent(orderId, null, `Paid amount ₹${p.amount / 100} does not match the order total. Please check in Razorpay.`, actor);
  }
  if (o.payment_status === 'paid') { await ensureInvoiceQuietly(orderId); return true; }
  const { data: upd } = await sb.from('orders').update({ payment_status: 'paid', status: 'payment_confirmed', updated_at: new Date().toISOString() })
    .eq('id', orderId).in('payment_status', ['pending', 'failed']).select('id');
  if (upd?.length) {
    await sb.rpc('apply_order_stock', { p_order: orderId });
    await logEvent(orderId, 'payment_confirmed', `Payment received (${p.method || 'online'}, ${p.id}).`, actor);
    await ensureInvoiceQuietly(orderId);
  }
  return true;
}

export async function markFailed(orderId: string, p: { id: string; order_id: string; amount: number; method?: string; reason?: string; raw?: any }, actor: string) {
  const sb = db();
  await sb.from('payment_transactions').upsert({
    order_id: orderId, kind: 'payment', dedupe_key: 'pay:' + p.id, provider_payment_id: p.id, provider_order_id: p.order_id, amount: p.amount / 100,
    status: 'failed', method: p.method || null, raw: p.raw || null,
  }, { onConflict: 'dedupe_key', ignoreDuplicates: true });
  const { data: upd } = await sb.from('orders').update({ payment_status: 'failed', updated_at: new Date().toISOString() }).eq('id', orderId).eq('payment_status', 'pending').select('id');
  if (upd?.length) await logEvent(orderId, null, `Payment attempt failed${p.reason ? ': ' + p.reason : ''}.`, actor);
}
