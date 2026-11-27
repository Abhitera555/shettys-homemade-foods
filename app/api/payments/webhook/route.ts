import { db } from '@/lib/db';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { confirmPaid, markFailed, logEvent } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/**
 * Razorpay webhook. Set it up in Razorpay → Settings → Webhooks with the URL
 * https://<site>/api/payments/webhook, the secret in RAZORPAY_WEBHOOK_SECRET, and the events
 * payment.captured, payment.failed, order.paid, refund.processed, refund.failed.
 * It confirms payments even if the customer closes the browser before returning to the site.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get('x-razorpay-signature') || '')) return new Response('invalid signature', { status: 401 });
  let ev: any;
  try { ev = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
  try {
    const pay = ev.payload?.payment?.entity;
    const ref = ev.payload?.refund?.entity;
    const rzOrder = pay?.order_id || ev.payload?.order?.entity?.id;
    const sb = db();
    if (ev.event === 'payment.captured' || ev.event === 'order.paid') {
      const { data: o } = await sb.from('orders').select('id').eq('razorpay_order_id', rzOrder).maybeSingle();
      if (o && pay) await confirmPaid(o.id, { id: pay.id, order_id: pay.order_id, amount: pay.amount, method: pay.method, status: pay.status, raw: { id: pay.id, method: pay.method, status: pay.status, vpa: pay.vpa, bank: pay.bank, wallet: pay.wallet } }, 'razorpay');
    } else if (ev.event === 'payment.failed') {
      const { data: o } = await sb.from('orders').select('id').eq('razorpay_order_id', rzOrder).maybeSingle();
      if (o && pay) await markFailed(o.id, { id: pay.id, order_id: pay.order_id, amount: pay.amount, method: pay.method, reason: pay.error_description, raw: { id: pay.id, error_code: pay.error_code } }, 'razorpay');
    } else if ((ev.event === 'refund.processed' || ev.event === 'refund.failed') && ref) {
      const { data: t } = await sb.from('payment_transactions').select('id,order_id,status').eq('dedupe_key', 'refund:' + ref.id).maybeSingle();
      const status = ev.event === 'refund.processed' ? 'processed' : 'failed';
      if (t && t.status !== status) {
        await sb.from('payment_transactions').update({ status }).eq('id', t.id);
        await logEvent(t.order_id, null, `Refund ${ref.id} ${status === 'processed' ? 'completed by the bank' : 'failed. Please check in Razorpay'}.`, 'razorpay');
      }
    }
  } catch (e) {
    console.error('webhook', e);
    return new Response('error', { status: 500 }); // Razorpay retries
  }
  return new Response('ok');
}
