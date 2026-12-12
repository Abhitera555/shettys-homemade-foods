import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { rupee2, dateIN, PAYMENT_STATUS } from '@/lib/format';
import { PrintButton } from '@/components/admin/PrintButton';

export const dynamic = 'force-dynamic';
export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [{ data: o }, s] = await Promise.all([db().from('orders').select('*, items:order_items(*)').eq('id', id).maybeSingle(), getSettings()]);
  if (!o) return <p style={{ padding: 40 }}>Order not found.</p>;
  const b = s.business;
  return (
    <div className="inv">
      <style>{`.inv{max-width:780px;margin:0 auto;padding:32px 24px;font-family:Figtree,sans-serif;color:#2b1a10;background:#fff}
        .inv h1{font:400 30px Gloock,serif;margin:0}.inv table{width:100%;border-collapse:collapse;margin:18px 0}.inv th,.inv td{padding:8px;border-bottom:1px solid #e5d5bd;text-align:left;font-size:14px}
        .inv .r{text-align:right}.inv .top{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}.inv .muted{color:#6b4a36;font-size:13px}
        .inv .tot td{font-weight:700;font-size:16px;border-bottom:0}.inv .bar{display:flex;gap:10px;justify-content:flex-end;margin-bottom:16px}
        @media print{.inv .bar{display:none}.inv{padding:0}body{background:#fff}}`}</style>
      <div className="bar"><PrintButton /></div>
      <div className="top">
        <div><img src={b.logo} alt="" width={64} height={64} /><h1>{b.name}</h1><p className="muted">{b.legal_name && b.legal_name !== b.name ? <>{b.legal_name}<br /></> : null}{[b.address, b.phone, b.email].filter(Boolean).join(' · ')}{b.fssai ? <><br />FSSAI Lic. No.: {b.fssai}</> : null}{b.gst ? <><br />GSTIN: {b.gst}</> : null}</p></div>
        <div className="r"><h2 style={{ margin: 0 }}>Invoice</h2><p className="muted">Order {o.number}<br />Date {dateIN(o.created_at)}<br />{o.payment_method === 'cod' ? 'Cash on delivery' : o.payment_method === 'upi' ? 'UPI' : 'Paid online'}{o.upi_ref ? ` (ref ${o.upi_ref})` : ''} · {PAYMENT_STATUS[o.payment_status]}</p></div>
      </div>
      <p><b>Bill to / ship to</b><br />{o.name}, {o.phone}<br />{o.house}, {o.street}{o.landmark ? `, ${o.landmark}` : ''}<br />{o.city} {o.pin}, {o.state}</p>
      <table>
        <thead><tr><th>Item</th><th>Size</th><th className="r">Price</th><th className="r">Qty</th><th className="r">Amount</th></tr></thead>
        <tbody>
          {o.items.map((x: any) => <tr key={x.id}><td>{x.name}</td><td>{x.variant}</td><td className="r">{rupee2(x.price)}</td><td className="r">{x.qty}</td><td className="r">{rupee2(x.total)}</td></tr>)}
          <tr><td colSpan={4} className="r">Subtotal</td><td className="r">{rupee2(o.subtotal)}</td></tr>
          {Number(o.discount) > 0 && <tr><td colSpan={4} className="r">Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}</td><td className="r">−{rupee2(o.discount)}</td></tr>}
          <tr><td colSpan={4} className="r">Delivery</td><td className="r">{rupee2(o.delivery)}</td></tr>
          <tr className="tot"><td colSpan={4} className="r">Total (incl. taxes)</td><td className="r">{rupee2(o.total)}</td></tr>
        </tbody>
      </table>
      <p className="muted">Thank you for supporting a homemade food business. {b.tagline}</p>
    </div>
  );
}
