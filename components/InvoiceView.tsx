import type { InvoiceData } from '@/lib/invoice';

const inr = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** On-screen invoice (same content as the PDF). Items stack on phones and become a table on wider screens. */
export function InvoiceView({ number, data: d, paymentStatus, paymentRef, cancelled }: { number: string; data: InvoiceData; paymentStatus: string; paymentRef: string | null; cancelled: boolean }) {
  const s = d.seller, gst = d.gst;
  return (
    <article className="invc" aria-label={`${d.title} ${number}`}>
      <header className="invc-top">
        <div className="invc-seller">
          <img src="/img/logo-invoice.png" alt="" width={48} height={48} />
          <div>
            <p className="invc-name">{s.name}</p>
            {s.legal_name && s.legal_name !== s.name && <p>{s.legal_name}</p>}
            {s.address && <p>{s.address}</p>}
            <p>{[s.phone, s.email].filter(Boolean).join(' · ')}</p>
            {s.fssai && <p>FSSAI Lic. No.: {s.fssai}</p>}
            {s.gst && <p>GSTIN: {s.gst} · State: {s.state}</p>}
          </div>
        </div>
        <dl className="invc-meta">
          <div className="invc-title">{d.title}</div>
          <div><dt>Invoice no.</dt><dd><b>{number}</b></dd></div>
          <div><dt>Invoice date</dt><dd>{day(d.issued_at)}</dd></div>
          <div><dt>Order no.</dt><dd>{d.order.number}</dd></div>
          <div><dt>Order date</dt><dd>{day(d.order.date)}</dd></div>
        </dl>
      </header>

      {cancelled && <p className="invc-stamp">This order was cancelled. Any amount paid is refunded as per our refund policy.</p>}

      <div className="invc-parties">
        <section><h3>Bill to / ship to</h3><p><b>{d.buyer.name}</b></p>{d.buyer.lines.map((l, i) => <p key={i}>{l}</p>)}<p>{d.buyer.state}</p><p className="m">Phone {d.buyer.phone}{d.buyer.email ? ` · ${d.buyer.email}` : ''}</p></section>
        <section><h3>Payment</h3><p><b>{d.payment.label}</b></p><p>{paymentStatus}</p>{paymentRef && <p className="m">Reference: {paymentRef}</p>}{gst && <p className="m">Place of supply: {d.buyer.state}</p>}</section>
      </div>

      <table className="invc-items">
        <thead><tr><th>#</th><th>Item</th>{gst && <th>HSN</th>}<th>Pack</th><th className="r">Qty</th>{gst && <th className="r">GST</th>}<th className="r">Price</th><th className="r">Amount</th></tr></thead>
        <tbody>
          {d.items.map((l, i) => (
            <tr key={i}>
              <td data-l="#">{i + 1}</td>
              <td className="invc-it">{l.name}<span className="invc-sub">{l.variant} · {l.qty} × {inr(l.price)}{gst ? ` · GST ${l.rate ?? 0}%` : ''}</span></td>
              {gst && <td data-l="HSN">{l.hsn || '—'}</td>}
              <td data-l="Pack">{l.variant}</td>
              <td className="r" data-l="Qty">{l.qty}</td>
              {gst && <td className="r" data-l="GST">{l.rate ?? 0}%</td>}
              <td className="r" data-l="Price">{inr(l.price)}</td>
              <td className="r invc-amt">{inr(l.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="invc-sum">
        <dl>
          <div><dt>Subtotal</dt><dd>{inr(d.subtotal)}</dd></div>
          {d.discount > 0 && <div><dt>Discount{d.coupon ? ` (${d.coupon})` : ''}</dt><dd>−{inr(d.discount)}</dd></div>}
          <div><dt>Delivery</dt><dd>{d.delivery > 0 ? inr(d.delivery) : 'Free'}</dd></div>
          <div className="g"><dt>Total</dt><dd>{inr(d.total)}</dd></div>
        </dl>
        <p className="invc-words"><span>Amount in words</span>{d.words}</p>
      </div>

      {gst && (
        <section className="invc-gst"><h3>GST summary (included in the prices above)</h3>
          <table><thead><tr><th>Rate</th><th className="r">Taxable value</th>{gst.intra ? <><th className="r">CGST</th><th className="r">SGST</th></> : <th className="r">IGST</th>}<th className="r">Total tax</th></tr></thead>
            <tbody>{gst.rows.map((r, i) => <tr key={i}><td>{r.rate}%</td><td className="r">{inr(r.taxable)}</td>{gst.intra ? <><td className="r">{inr(r.cgst)}</td><td className="r">{inr(r.sgst)}</td></> : <td className="r">{inr(r.igst)}</td>}<td className="r">{inr(r.cgst + r.sgst + r.igst)}</td></tr>)}</tbody></table>
        </section>
      )}

      <footer className="invc-notes">
        {d.notes.map((n, i) => <p key={i}>{n}</p>)}
        <p>Questions about this order? {[s.phone, s.email].filter(Boolean).join(' or ')}</p>
        <p>Thank you for supporting a homemade food business.</p>
      </footer>
    </article>
  );
}
