import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
export const GET = handle(async (req) => {
  const a = await adminApi('customers'); if (a instanceof Response) return a;
  const u = new URL(req.url);
  const id = u.searchParams.get('id');
  if (id) {
    const [{ data: c }, { data: orders }, { data: addrs }] = await Promise.all([
      db().from('customers').select('*').eq('id', id).maybeSingle(),
      db().from('orders').select('id,number,total,status,payment_status,created_at').eq('customer_id', id).order('created_at', { ascending: false }),
      db().from('customer_addresses').select('*').eq('customer_id', id).order('created_at', { ascending: false }),
    ]);
    return ok({ customer: c, orders, addresses: addrs });
  }
  const t = (u.searchParams.get('q') || '').trim().replace(/[%,()]/g, ' ');
  let q = db().from('customers').select('*, orders(total,status)').order('last_order_at', { ascending: false, nullsFirst: false }).limit(500);
  if (t) q = q.or(`name.ilike.%${t}%,phone.ilike.%${t}%,email.ilike.%${t}%`);
  const { data } = await q;
  const rows = (data || []).map((c: any) => {
    const done = (c.orders || []).filter((o: any) => !['cancelled', 'refunded', 'payment_pending'].includes(o.status));
    return { id: c.id, name: c.name, phone: c.phone, email: c.email, created_at: c.created_at, last_order_at: c.last_order_at, orders: done.length, spent: done.reduce((n: number, o: any) => n + Number(o.total), 0) };
  });
  return ok({ rows });
});
