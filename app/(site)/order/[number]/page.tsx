import Link from 'next/link';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getSettings, waLink } from '@/lib/settings';
import { rupee, statusName, PAYMENT_STATUS, dateTimeIN } from '@/lib/format';
import { RetryPay } from '@/components/RetryPay';
import { TickIcon } from '@/components/icons';
import { razorpayConfigured } from '@/lib/env';
import { UpiPay } from '@/components/UpiPay';
import { upiLinks, upiIdOk } from '@/lib/upi';
import QRCode from 'qrcode';
import { ensureInvoiceQuietly } from '@/lib/invoice';
import { DocIcon } from '@/components/icons';

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false } };
type P = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> };

const TRACK = ['order_placed', 'preparing', 'shipped', 'out_for_delivery', 'delivered'];
const TRACK_LABEL: Record<string, string> = { order_placed: 'Order confirmed', preparing: 'Being prepared', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered' };
const STAGE: Record<string, number> = { order_placed: 0, payment_confirmed: 0, processing: 1, preparing: 1, ready: 1, shipped: 2, out_for_delivery: 3, delivered: 4 };

export default async function OrderPage({ params, searchParams }: P) {
  const { number } = await params; const { t } = await searchParams;
  const { data: o } = await db().from('orders').select('*, items:order_items(*), events:order_events(status,created_at)').eq('number', number).maybeSingle();
  if (!o || !t || o.token !== t) {
    return <main className="wrap" style={{ padding: '40px 20px 60px', maxWidth: 640 }}><h1 className="ph1">Order not found</h1><p className="psub">Use the link from your confirmation, or look up your order with its number and your mobile number.</p><Link className="btn primary" href="/track">Track an order</Link></main>;
  }
  const [s, invNo] = await Promise.all([getSettings(), ensureInvoiceQuietly(o.id)]);
  const invQ = `t=${encodeURIComponent(o.token)}`;
  const pending = o.payment_method === 'razorpay' && ['pending', 'failed'].includes(o.payment_status) && o.status !== 'cancelled';
  const upiDue = o.payment_method === 'upi' && ['pending', 'failed'].includes(o.payment_status) && o.status !== 'cancelled';
  const upiCheck = o.payment_method === 'upi' && o.payment_status === 'verifying' && o.status !== 'cancelled';
  // The shop's UPI ID could be changed later; the order is always paid to the current one.
  const links = upiDue && upiIdOk(s.payments.upi_id) ? upiLinks(s, { number: o.number, total: Number(o.total) }) : null;
  const qr = links ? await QRCode.toString(links.any, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#2b1a10', light: '#ffffff' } }) : '';
  const stage = STAGE[o.status] ?? -1;
  const stopped = ['cancelled', 'refunded'].includes(o.status);
  const wa = waLink(s, `Hi ${s.business.name}, about my order ${o.number} (${o.items.length} item${o.items.length === 1 ? '' : 's'}, ${rupee(o.total)}).`);
  const when = (st: string) => { const e = (o.events || []).filter((x: any) => x.status === st).sort((a: any, b: any) => a.created_at.localeCompare(b.created_at))[0]; return e ? dateTimeIN(e.created_at) : ''; };
  return (
    <main className="wrap ck-wrap">
      <div className="done">
        {!pending && !stopped && !upiDue && <span className="tick" aria-hidden="true"><TickIcon /></span>}
        <h1 className="ph1">
          {upiDue ? `Pay ${rupee(o.total)} to confirm order ${o.number}` : upiCheck ? 'Thank you! We’re checking your payment' : pending ? 'Your payment didn’t go through yet' : stopped ? `Order ${o.number} was ${statusName(o.status).toLowerCase()}` : stage <= 0 ? `Thank you, ${o.name.split(' ')[0]}! Your order is confirmed.` : `Order ${o.number}: ${statusName(o.status)}`}
        </h1>
        <p>Order <b>{o.number}</b> · {rupee(o.total)} · {o.payment_method === 'cod' ? 'Cash on delivery' : PAYMENT_STATUS[o.payment_status]}</p>
        {upiDue && (links
          ? <UpiPay number={o.number} token={o.token} total={rupee(o.total)} upiId={s.payments.upi_id} payee={s.payments.upi_name || s.business.name} links={links} qr={qr} submitted={o.upi_ref} />
          : <p className="psub">PhonePe / Google Pay payment isn’t available right now. Please <a href={wa}>message us on WhatsApp</a> and we’ll help you pay.</p>)}
        {upiCheck && <p className="psub">We got your UPI reference <b>{o.upi_ref}</b>. We’ll check it in our account and confirm your order on WhatsApp, usually within a few hours. You don’t need to pay again.</p>}
        {pending && (razorpayConfigured() ? <RetryPay number={o.number} token={o.token} bizName={s.business.name} total={rupee(o.total)} /> : null)}
        {pending && <p className="psub">If money was taken from your account, don’t pay again: the order confirms automatically within a few minutes. Questions? <a href={wa}>Message us on WhatsApp</a>.</p>}
        {!pending && !stopped && !upiDue && !upiCheck && (
          <ol className="tracker" aria-label="Order progress">
            {TRACK.map((k, i) => <li key={k} className={i < stage ? 'past' : i === stage ? 'now' : ''} aria-current={i === stage ? 'step' : undefined}><b>{TRACK_LABEL[k]}</b><small>{i === 0 ? dateTimeIN(o.created_at) : when(k)}</small></li>)}
          </ol>
        )}
        <ul className="olist">
          {o.items.map((x: any) => <li key={x.id}><span>{x.name} ({x.variant}) × {x.qty}</span><b>{rupee(x.total)}</b></li>)}
          <li><span>Subtotal</span><span>{rupee(o.subtotal)}</span></li>
          {Number(o.discount) > 0 && <li><span>Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}</span><span>−{rupee(o.discount)}</span></li>}
          <li><span>Delivery</span><span>{Number(o.delivery) ? rupee(o.delivery) : 'Free'}</span></li>
          <li className="tot"><span>Total</span><b>{rupee(o.total)}</b></li>
        </ul>
        {invNo ? (
          <div className="invcard">
            <span className="invcard-ic" aria-hidden="true"><DocIcon /></span>
            <div className="invcard-t"><b>Your invoice</b><small>{invNo}</small></div>
            <div className="invcard-acts">
              <Link className="btn ghost sm" href={`/order/${o.number}/invoice?${invQ}`}>View</Link>
              <a className="btn primary sm" href={`/api/invoice/${o.number}?${invQ}&dl=1`}>Download PDF</a>
            </div>
          </div>
        ) : !stopped && <p className="psub">Your invoice will appear here once your payment is confirmed.</p>}
        <p className="psub">Delivering to {o.name}, {o.house}, {o.street}{o.landmark ? `, near ${o.landmark}` : ''}, {o.city} {o.pin}, {o.state}.</p>
        <p className="psub">We’ll keep you updated on WhatsApp at {o.phone.replace(/(\d{2})\d{5}(\d{3})/, '$1•••••$2')}. Save this page to check your order any time.</p>
        <div className="ctas"><a className="btn wa" href={wa}>Ask about this order</a><Link className="btn ghost" href="/shop">Keep shopping</Link></div>
      </div>
    </main>
  );
}
