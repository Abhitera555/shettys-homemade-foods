import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { loadInvoice } from '@/lib/invoice';
import { InvoiceView } from '@/components/InvoiceView';
import { PrintButton } from '@/components/admin/PrintButton';
import { PAYMENT_STATUS } from '@/lib/format';

export const dynamic = 'force-dynamic';
export default async function AdminInvoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { data: o } = await db().from('orders').select('number').eq('id', id).maybeSingle();
  if (!o) return <p style={{ padding: 40 }}>Order not found.</p>;
  const r = await loadInvoice(o.number, { admin: true });
  if (!r?.invoice) return <p style={{ padding: 40, fontFamily: 'system-ui' }}>No invoice yet for {o.number}. Online and UPI orders get their invoice when the payment is confirmed.</p>;
  const ord = r.order;
  return (
    <main className="wrap invc-wrap">
      <div className="invc-bar">
        <a className="link" href={`/admin/orders/${id}`}>← Back to order {ord.number}</a>
        <div className="invc-acts">
          <a className="btn primary" href={`/api/invoice/${ord.number}?dl=1`}>Download PDF</a>
          <PrintButton label="Print" className="btn ghost" />
        </div>
      </div>
      <InvoiceView number={r.invoice.number} data={r.invoice.data} cancelled={ord.status === 'cancelled'} paymentRef={r.ref || null}
        paymentStatus={ord.payment_method === 'cod' && ord.payment_status === 'cod_due' ? 'To be paid on delivery' : PAYMENT_STATUS[ord.payment_status] || ord.payment_status} />
    </main>
  );
}
