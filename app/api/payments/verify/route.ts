import { db } from '@/lib/db';
import { ok, body, handle, fail } from '@/lib/http';
import { verifyCheckoutSignature, fetchRzpPayment } from '@/lib/razorpay';
import { confirmPaid } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/** Called by the browser after Razorpay Checkout succeeds. The signature proves the payment is genuine. */
export const POST = handle(async (req) => {
  const b = await body(req);
  const rzOrder = String(b.razorpay_order_id || ''), payId = String(b.razorpay_payment_id || ''), sig = String(b.razorpay_signature || '');
  if (!rzOrder || !payId || !sig) return fail('Payment details are missing.');
  if (!verifyCheckoutSignature(rzOrder, payId, sig)) return fail('We couldn’t verify this payment. If money was taken, it will be confirmed automatically or refunded.', 400);
  const { data: o } = await db().from('orders').select('id,number,token').eq('razorpay_order_id', rzOrder).maybeSingle();
  if (!o) return fail('Order not found.', 404);
  let p: any = null;
  try { p = await fetchRzpPayment(payId); } catch { /* fall back to the signed values */ }
  await confirmPaid(o.id, { id: payId, order_id: rzOrder, amount: p?.amount ?? 0, method: p?.method, status: p?.status, raw: p ? { id: p.id, method: p.method, status: p.status, vpa: p.vpa, bank: p.bank, wallet: p.wallet, card_network: p.card?.network } : null }, 'customer');
  return ok({ number: o.number, token: o.token });
});
