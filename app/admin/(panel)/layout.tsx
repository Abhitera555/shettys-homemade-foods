import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { Shell } from '@/components/admin/Shell';
export const dynamic = 'force-dynamic';
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  const [o, e] = await Promise.all([
    db().from('orders').select('id', { count: 'exact', head: true }).in('status', ['order_placed', 'payment_confirmed']),
    db().from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ]);
  return <Shell name={a.name || ''} email={a.email} counts={{ orders: o.count || 0, enquiries: e.count || 0 }}>{children}</Shell>;
}
