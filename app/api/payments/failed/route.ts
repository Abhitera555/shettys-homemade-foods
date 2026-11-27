import { db } from '@/lib/db';
import { ok, body, handle } from '@/lib/http';
import { fetchRzpPayment } from '@/lib/razorpay';
import { markFailed } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/** Browser reports a failed attempt; we confirm with Razorpay before recording it. */
export const POST = handle(async (req) => {
  const b = await body(req);
  const payId = String(b.razorpay_payment_id || '');
  if (!payId) return ok({ ok: true });
  const p = await fetchRzpPayment(payId).catch(() => null);
  if (!p || p.status !== 'failed' || !p.order_id) return ok({ ok: true });
  const { data: o } = await db().from('orders').select('id').eq('razorpay_order_id', p.order_id).maybeSingle();
  if (o) await markFailed(o.id, { id: p.id, order_id: p.order_id, amount: p.amount, method: p.method, reason: p.error_description, raw: { id: p.id, error_code: p.error_code, error_description: p.error_description } }, 'customer');
  return ok({ ok: true });
});
