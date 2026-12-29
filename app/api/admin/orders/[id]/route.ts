import { ensureInvoiceQuietly } from '@/lib/invoice';
import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { ORDER_STATUSES, statusName } from '@/lib/format';
import { logEvent } from '@/lib/orders';
import { refundRzpPayment } from '@/lib/razorpay';
import { razorpayConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';
type C = { params: Promise<{ id: string }> };

async function load(id: string) {
  const { data } = await db().from('orders').select('*, items:order_items(*), events:order_events(*), payments:payment_transactions(*)').eq('id', id).maybeSingle();
  if (data) {
    data.events.sort((a: any, b: any) => b.created_at.localeCompare(a.created_at)); data.payments.sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
    data.invoice_number = await ensureInvoiceQuietly(id);
  }
  return data;
}

export const GET = handle(async (_req, ctx: C) => {
  const a = await adminApi('orders'); if (a instanceof Response) return a;
  const o = await load((await ctx.params).id);
  return o ? ok({ order: o }) : fail('Order not found.', 404);
});

/** Change status and/or internal notes. Cancelling puts the stock back. */
export const PATCH = handle(async (req, ctx: C) => {
  const a = await adminApi('orders'); if (a instanceof Response) return a;
  const id = (await ctx.params).id; const b = await body(req);
  const o = await load(id); if (!o) return fail('Order not found.', 404);
  const upd: any = { updated_at: new Date().toISOString() };
  if (typeof b.internal_notes === 'string') upd.internal_notes = b.internal_notes.slice(0, 5000);
  if (b.status && b.status !== o.status) {
    if (!ORDER_STATUSES.some((s) => s[0] === b.status)) return fail('Unknown status.');
    if (['razorpay', 'upi'].includes(o.payment_method) && o.payment_status !== 'paid' && !['cancelled', 'payment_pending'].includes(b.status) && !b.force)
      return fail(o.payment_method === 'upi' ? 'This UPI payment isn’t confirmed yet. Check it in your PhonePe / Google Pay app and tap “Payment received” first.' : 'This order hasn’t been paid yet. Wait for the payment, or cancel the order.', 409, { needsForce: true });
    upd.status = b.status;
  }
  const { error } = await db().from('orders').update(upd).eq('id', id);
  if (error) return fail(error.message);
  if (upd.status) {
    if (['cancelled', 'refunded'].includes(upd.status)) await db().rpc('restore_order_stock', { p_order: id });
    else if (o.stock_applied === false && !['payment_pending'].includes(upd.status)) await db().rpc('apply_order_stock', { p_order: id });
    await logEvent(id, upd.status, `Status changed to ${statusName(upd.status)}${b.note ? ': ' + String(b.note).slice(0, 300) : ''}.`, a.email);
  } else if (typeof b.internal_notes === 'string') await logEvent(id, null, 'Internal note updated.', a.email);
  return ok({ order: await load(id) });
});

/** Actions: refund (Razorpay), cod_paid, upi_paid, upi_not_received. */
export const POST = handle(async (req, ctx: C) => {
  const a = await adminApi('orders'); if (a instanceof Response) return a;
  const id = (await ctx.params).id; const b = await body(req);
  const o = await load(id); if (!o) return fail('Order not found.', 404);
  if (b.action === 'upi_paid') {
    if (o.payment_method !== 'upi') return fail('Only for PhonePe / Google Pay (UPI) orders.');
    if (o.payment_status === 'paid') return ok({ order: o });
    await db().from('orders').update({ payment_status: 'paid', ...(['payment_pending', 'order_placed'].includes(o.status) ? { status: 'payment_confirmed' } : {}), updated_at: new Date().toISOString() }).eq('id', id);
    await db().from('payment_transactions').upsert({ order_id: id, provider: 'upi', kind: 'payment', dedupe_key: 'upi:' + id, provider_payment_id: o.upi_ref || null, amount: o.total, status: 'captured', method: 'upi' }, { onConflict: 'dedupe_key', ignoreDuplicates: true });
    if (o.stock_applied === false) await db().rpc('apply_order_stock', { p_order: id });
    await logEvent(id, 'payment_confirmed', `UPI payment received${o.upi_ref ? ' (reference ' + o.upi_ref + ')' : ''}. Checked by ${a.email}.`, a.email);
    await ensureInvoiceQuietly(id);
    return ok({ order: await load(id) });
  }
  if (b.action === 'upi_not_received') {
    if (o.payment_method !== 'upi' || o.payment_status === 'paid') return fail('Nothing to change.');
    await db().from('orders').update({ payment_status: 'pending', upi_ref: null, upi_submitted_at: null, updated_at: new Date().toISOString() }).eq('id', id);
    await logEvent(id, null, `UPI payment not found${o.upi_ref ? ' for reference ' + o.upi_ref : ''}. The customer can enter the right reference or pay again from their order link.`, a.email);
    return ok({ order: await load(id) });
  }
  if (b.action === 'cod_paid') {
    if (o.payment_method !== 'cod') return fail('Only for cash-on-delivery orders.');
    await db().from('orders').update({ payment_status: 'paid' }).eq('id', id);
    await db().from('payment_transactions').upsert({ order_id: id, provider: 'cod', kind: 'payment', dedupe_key: 'cod:' + id, amount: o.total, status: 'collected', method: 'cash' }, { onConflict: 'dedupe_key', ignoreDuplicates: true });
    await logEvent(id, null, 'Cash on delivery collected.', a.email);
    return ok({ order: await load(id) });
  }
  if (b.action === 'refund') {
    if (!razorpayConfigured()) return fail('Razorpay isn’t connected.');
    const pay = (o.payments || []).filter((p: any) => p.kind === 'payment' && p.provider === 'razorpay' && ['captured', 'authorized'].includes(p.status)).pop();
    if (!pay || o.payment_status === 'refunded') return fail('There is no online payment to refund on this order.');
    const refunded = (o.payments || []).filter((p: any) => p.kind === 'refund' && p.status !== 'failed').reduce((n: number, p: any) => n + Number(p.amount), 0);
    const left = Math.round((Number(pay.amount) - refunded) * 100) / 100;
    const amt = b.amount == null || b.amount === '' ? left : Math.round(Number(b.amount) * 100) / 100;
    if (!(amt > 0) || amt > left) return fail(`Enter an amount between ₹1 and ₹${left}.`);
    const rf = await refundRzpPayment(pay.provider_payment_id, Math.round(amt * 100), { order_number: o.number, by: a.email });
    await db().from('payment_transactions').insert({ order_id: id, provider: 'razorpay', kind: 'refund', dedupe_key: 'refund:' + rf.id, provider_payment_id: pay.provider_payment_id, provider_refund_id: rf.id, amount: amt, status: rf.status || 'pending', raw: { id: rf.id, status: rf.status } });
    const full = Math.abs(left - amt) < 0.01;
    await db().from('orders').update({ payment_status: full ? 'refunded' : 'partially_refunded', ...(full ? { status: 'refunded' } : {}), updated_at: new Date().toISOString() }).eq('id', id);
    if (full) await db().rpc('restore_order_stock', { p_order: id });
    await logEvent(id, full ? 'refunded' : null, `Refund of ₹${amt} started (${rf.id}). It reaches the customer in 5–7 working days.${b.reason ? ' Reason: ' + String(b.reason).slice(0, 200) : ''}`, a.email);
    return ok({ order: await load(id) });
  }
  return fail('Unknown action.');
});
