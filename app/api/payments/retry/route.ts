import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { env, razorpayConfigured } from '@/lib/env';
import { createRzpOrder } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';
/** Lets a customer finish paying for an order whose payment didn't go through. */
export const POST = handle(async (req) => {
  const b = await body(req);
  if (!razorpayConfigured()) return fail('Online payment isn’t available right now.');
  const { data: o } = await db().from('orders').select('id,number,token,total,status,payment_status,payment_method,razorpay_order_id,name,phone,email').eq('number', String(b.number || '')).maybeSingle();
  if (!o || o.token !== String(b.token || '')) return fail('Order not found.', 404);
  if (o.payment_method !== 'razorpay' || !['pending', 'failed'].includes(o.payment_status) || o.status === 'cancelled') return fail('This order doesn’t need a payment.');
  let rzId = o.razorpay_order_id;
  if (!rzId) { const rz = await createRzpOrder(Math.round(Number(o.total) * 100), o.number, { order_number: o.number, order_id: o.id }); rzId = rz.id; await db().from('orders').update({ razorpay_order_id: rzId }).eq('id', o.id); }
  return ok({ key: env.razorpayKeyId, order_id: rzId, amount: Math.round(Number(o.total) * 100), name: o.name, phone: o.phone, email: o.email || '' });
});
