import { loadInvoice } from '@/lib/invoice';
import { invoicePdf } from '@/lib/invoicePdf';
import { getAdmin } from '@/lib/auth';
import { PAYMENT_STATUS } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The invoice PDF. Customers need their order link's token; signed-in admins don't. Add ?dl=1 to download. */
export async function GET(req: Request, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const u = new URL(req.url);
  const token = u.searchParams.get('t') || '';
  const admin = !token ? !!(await getAdmin()) : false;
  if (!token && !admin) return new Response('Open this invoice from your order page.', { status: 401 });
  if (!admin && (await limited('inv:' + (await clientIp()), 60, 600))) return new Response('Too many requests. Please try again in a few minutes.', { status: 429 });
  const r = await loadInvoice(number, { token, admin });
  if (!r) return new Response('Invoice not found.', { status: 404 });
  if (!r.invoice) return new Response('The invoice is ready once your payment is confirmed.', { status: 409 });
  const o = r.order;
  const pdf = await invoicePdf({
    number: r.invoice.number, data: r.invoice.data,
    paymentStatus: o.payment_method === 'cod' && o.payment_status === 'cod_due' ? 'To be paid on delivery' : PAYMENT_STATUS[o.payment_status] || o.payment_status,
    paymentRef: r.ref || null, cancelled: o.status === 'cancelled',
  });
  const file = `Shettys-Invoice-${r.invoice.number.replace(/\//g, '-')}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${u.searchParams.get('dl') ? 'attachment' : 'inline'}; filename="${file}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
