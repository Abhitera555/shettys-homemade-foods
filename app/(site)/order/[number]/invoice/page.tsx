import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadInvoice, invoiceLinks } from '@/lib/invoice';
import { InvoiceView } from '@/components/InvoiceView';
import { PrintButton } from '@/components/admin/PrintButton';
import { PAYMENT_STATUS } from '@/lib/format';
import { dbConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Invoice', robots: { index: false, follow: false } };

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  if (!dbConfigured()) notFound();
  const { number } = await params; const { t = '' } = await searchParams;
  const r = t ? await loadInvoice(number, { token: t }) : null;
  if (!r) notFound();
  const o = r.order;
  const back = `/order/${o.number}?t=${encodeURIComponent(o.token)}`;
  if (!r.invoice) {
    return (
      <main className="wrap narrow">
        <h1 className="ph1">Invoice</h1>
        <p className="psub">Your invoice will be ready here as soon as your payment for order {o.number} is confirmed.</p>
        <p><Link className="btn ghost" href={back}>Back to your order</Link></p>
      </main>
    );
  }
  const links = invoiceLinks(o);
  return (
    <main className="wrap invc-wrap">
      <div className="invc-bar">
        <Link className="link" href={back}>← Back to order {o.number}</Link>
        <div className="invc-acts">
          <a className="btn primary" href={links.download.replace(/^https?:\/\/[^/]+/, '')}>Download PDF</a>
          <PrintButton label="Print" className="btn ghost" />
        </div>
      </div>
      <InvoiceView number={r.invoice.number} data={r.invoice.data} cancelled={o.status === 'cancelled'} paymentRef={r.ref || null}
        paymentStatus={o.payment_method === 'cod' && o.payment_status === 'cod_due' ? 'To be paid on delivery' : PAYMENT_STATUS[o.payment_status] || o.payment_status} />
    </main>
  );
}
