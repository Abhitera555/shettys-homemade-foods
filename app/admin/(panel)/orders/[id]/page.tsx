'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, useUI, R } from '@/components/admin/ui';
import { ORDER_STATUSES, statusName, PAYMENT_STATUS } from '@/lib/format';

const FLOW = ['order_placed', 'payment_confirmed', 'processing', 'preparing', 'ready', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast, confirm } = useUI();
  const [o, setO] = useState<any>(null); const [err, setErr] = useState('');
  const [notes, setNotes] = useState(''); const [busy, setBusy] = useState(false);
  const [refund, setRefund] = useState<{ amount: string; reason: string } | null>(null);
  useEffect(() => { api(`/api/admin/orders/${id}`).then((r) => { if (r.ok) { setO(r.order); setNotes(r.order.internal_notes || ''); } else setErr(r.error); }); }, [id]);
  if (!o) return <p className="loading">{err || 'Loading…'}</p>;

  async function setStatus(s: string, force = false) {
    if (s === o.status) return;
    if (s === 'cancelled' && !(await confirm({ title: `Cancel order ${o.number}?`, body: o.payment_status === 'paid' ? 'Stock goes back to the shop. The payment is NOT refunded automatically: use “Refund” after cancelling.' : 'Stock goes back to the shop.', yes: 'Cancel order', danger: true }))) return;
    setBusy(true);
    const r = await api(`/api/admin/orders/${id}`, 'PATCH', { status: s, force });
    setBusy(false);
    if (r.needsForce) { if (await confirm({ title: 'This order isn’t paid yet', body: 'Online payment for this order hasn’t arrived. Move it forward anyway?', yes: 'Move anyway' })) return setStatus(s, true); return; }
    if (r.ok) { setO(r.order); toast(`Order ${o.number} marked ${statusName(s)}.`); } else toast(r.error);
  }
  async function act(body: any, msg: string) { setBusy(true); const r = await api(`/api/admin/orders/${id}`, 'POST', body); setBusy(false); if (r.ok) { setO(r.order); toast(msg); setRefund(null); } else toast(r.error); }
  const invLink = (x: any) => `${window.location.origin}/order/${x.number}/invoice?t=${encodeURIComponent(x.token)}`;
  const wa = (text: string) => `https://wa.me/91${o.phone}?text=${encodeURIComponent(text)}`;
  const first = o.name.split(' ')[0];
  const paidOnline = o.payments.filter((p: any) => p.kind === 'payment' && p.provider === 'razorpay' && ['captured', 'authorized'].includes(p.status));
  const refunded = o.payments.filter((p: any) => p.kind === 'refund' && p.status !== 'failed').reduce((n: number, p: any) => n + Number(p.amount), 0);
  const canRefund = paidOnline.length > 0 && o.payment_status !== 'refunded';

  return (
    <>
      <p className="muted"><Link href="/admin/orders">Orders</Link> / {o.number}</p>
      <div className="head"><div><h1 className="h">{o.number}</h1><p className="hsub">{new Date(o.created_at).toLocaleString('en-IN')} · <span className={'pill st-' + o.status}>{statusName(o.status)}</span> <span className="pill">{o.payment_method === 'cod' ? 'Cash on delivery' : o.payment_method === 'upi' ? 'PhonePe / Google Pay' : 'Online'}: {PAYMENT_STATUS[o.payment_status]}</span></p></div>
        <div className="acts">
          {o.invoice_number ? <>
            <a className="b g" href={`/admin/invoice/${o.id}`} target="_blank" rel="noopener">Invoice {o.invoice_number}</a>
            <a className="b g" href={`/api/invoice/${o.number}?dl=1`}>Download PDF</a>
          </> : <span className="muted" title="Online and UPI orders get an invoice when the payment is confirmed">No invoice yet</span>}
        </div></div>
      <div className="grid2">
        <div>
          <section className="card"><h2>Update status</h2>
            <div className="sts" role="group" aria-label="Order status">
              {ORDER_STATUSES.filter(([k]) => FLOW.includes(k) || k === 'cancelled').map(([k, l]) => <button key={k} type="button" disabled={busy} aria-pressed={o.status === k} onClick={() => setStatus(k)}>{l}</button>)}
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Then let the customer know:</p>
            <div className="sts">
              <a className="b g s" href={wa(`Hi ${first}, your Shetty’s Homemade Foods order ${o.number} is ${statusName(o.status).toLowerCase()}. Thank you!`)} target="_blank" rel="noopener">WhatsApp status update</a>
              {o.invoice_number && <a className="b g s" href={wa(`Hi ${first}, here is the invoice ${o.invoice_number} for your Shetty’s Homemade Foods order ${o.number}: ${invLink(o)}`)} target="_blank" rel="noopener">WhatsApp invoice</a>}
              {o.invoice_number && <button type="button" className="b g s" onClick={async () => { try { await navigator.clipboard.writeText(invLink(o)); toast('Invoice link copied. Only share it with this customer.'); } catch { toast('Couldn’t copy. Long-press the WhatsApp invoice button instead.'); } }}>Copy invoice link</button>}
              <a className="b g s" href={`tel:+91${o.phone}`}>Call {o.phone}</a>
              {o.email && <a className="b g s" href={`mailto:${o.email}?subject=${encodeURIComponent('Your order ' + o.number)}`}>Email</a>}
            </div>
          </section>
          <section className="card"><h2>Items</h2>
            <ul className="olist">
              {o.items.map((x: any) => <li key={x.id}><span>{x.name} ({x.variant}) × {x.qty}{x.sku ? <span className="sub">SKU {x.sku}</span> : null}</span><b>{R(x.total)}</b></li>)}
              <li><span>Subtotal</span><span>{R(o.subtotal)}</span></li>
              {Number(o.discount) > 0 && <li><span>Discount {o.coupon_code && `(${o.coupon_code})`}</span><span>−{R(o.discount)}</span></li>}
              <li><span>Delivery</span><span>{Number(o.delivery) ? R(o.delivery) : 'Free'}</span></li>
              <li className="tot"><span>Total</span><span>{R(o.total)}</span></li>
            </ul>
          </section>
          <section className="card"><h2>Payment</h2>
            {o.payments.length ? <ul className="olist">{o.payments.map((p: any) => (
              <li key={p.id}><span>{p.kind === 'refund' ? 'Refund' : 'Payment'} · {p.provider}{p.method ? ` (${p.method})` : ''}<span className="sub">{p.provider_refund_id || p.provider_payment_id || ''} · {new Date(p.created_at).toLocaleString('en-IN')} · {p.status}</span></span><b>{p.kind === 'refund' ? '−' : ''}{R(p.amount)}</b></li>
            ))}</ul> : <p className="muted">{o.payment_method === 'cod' ? 'Cash on delivery: collect on delivery.' : 'No payment received yet.'}</p>}
            {o.payment_method === 'upi' && o.payment_status !== 'paid' && (
              <div className={'upichk' + (o.payment_status === 'verifying' ? ' due' : '')}>
                {o.payment_status === 'verifying'
                  ? <><b>Customer says they paid {R(o.total)}.</b> UPI reference: <b className="mono">{o.upi_ref}</b>{o.upi_submitted_at ? <span className="sub">Sent {new Date(o.upi_submitted_at).toLocaleString('en-IN')}</span> : null}
                    <span className="sub">Open your PhonePe / Google Pay app (or bank statement), find {R(o.total)} with this reference, then confirm below.</span></>
                  : <span className="sub">Waiting for the customer to pay {R(o.total)} by UPI and send the reference number.</span>}
              </div>
            )}
            <div className="sts" style={{ marginTop: 10 }}>
              {o.payment_method === 'upi' && ['pending', 'verifying'].includes(o.payment_status) && <button type="button" className="b p s" disabled={busy} onClick={async () => { if (await confirm({ title: `Mark ${R(o.total)} as received?`, body: o.upi_ref ? `Only do this after you see the payment with reference ${o.upi_ref} in your UPI app or bank account.` : 'The customer hasn’t sent a reference. Only do this after you see the payment in your UPI app or bank account.', yes: 'Payment received' })) act({ action: 'upi_paid' }, 'Payment confirmed.'); }}>Payment received</button>}
              {o.payment_method === 'upi' && o.payment_status === 'verifying' && <button type="button" className="b dg s" disabled={busy} onClick={async () => { if (await confirm({ title: 'Payment not found?', body: 'The order goes back to “Awaiting payment” and the customer can enter the right reference or pay again from their order link. Message them on WhatsApp to let them know.', yes: 'Not received', danger: true })) act({ action: 'upi_not_received' }, 'Marked as not received.'); }}>Not received</button>}
              {o.payment_method === 'cod' && o.payment_status === 'cod_due' && <button type="button" className="b g s" disabled={busy} onClick={() => act({ action: 'cod_paid' }, 'Marked as paid.')}>Mark cash collected</button>}
              {canRefund && !refund && <button type="button" className="b dg s" onClick={() => setRefund({ amount: '', reason: '' })}>Refund…</button>}
            </div>
            {refund && (
              <div className="fg c2" style={{ marginTop: 12 }}>
                <label className="f"><span>Amount (₹)</span><small>Leave empty to refund the full {R(Number(paidOnline[paidOnline.length - 1]?.amount || 0) - refunded)}.</small><input inputMode="decimal" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} /></label>
                <label className="f"><span>Reason (optional)</span><input value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} /></label>
                <div className="w" style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="b g s" onClick={() => setRefund(null)}>Cancel</button>
                  <button type="button" className="b d s" disabled={busy} onClick={async () => { if (await confirm({ title: 'Send refund through Razorpay?', body: 'The money goes back to the customer’s original payment method in 5–7 working days. This can’t be undone.', yes: 'Refund', danger: true })) act({ action: 'refund', amount: refund.amount, reason: refund.reason }, 'Refund started.'); }}>Refund now</button>
                </div>
              </div>
            )}
          </section>
        </div>
        <div>
          <section className="card"><h2>Customer</h2>
            <dl className="kv"><dt>Name</dt><dd>{o.name}</dd><dt>Phone</dt><dd>{o.phone}</dd>{o.email && <><dt>Email</dt><dd>{o.email}</dd></>}
              <dt>Address</dt><dd>{o.house}, {o.street}{o.landmark ? `, near ${o.landmark}` : ''}<br />{o.city} {o.pin}, {o.state}</dd>
              {o.instructions && <><dt>Note</dt><dd><i>{o.instructions}</i></dd></>}</dl>
          </section>
          <section className="card"><h2>Internal notes</h2>
            <label className="f"><span className="sr">Notes</span><textarea rows={4} value={notes} placeholder="Only admins see this." onChange={(e) => setNotes(e.target.value)} /></label>
            <button type="button" className="b g s" style={{ marginTop: 8 }} disabled={notes === (o.internal_notes || '')} onClick={async () => { const r = await api(`/api/admin/orders/${id}`, 'PATCH', { internal_notes: notes }); if (r.ok) { setO(r.order); toast('Note saved.'); } else toast(r.error); }}>Save note</button>
          </section>
          <section className="card"><h2>History</h2>
            <ul className="timeline">{o.events.map((e: any) => <li key={e.id}>{e.note}<small>{new Date(e.created_at).toLocaleString('en-IN')} · {e.actor}</small></li>)}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
