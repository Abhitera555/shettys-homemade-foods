import 'server-only';
import { db } from './db';

const DONE = ['cancelled', 'refunded', 'payment_pending'];
const istDay = (d: string) => new Date(new Date(d).getTime() + 5.5 * 3600000).toISOString().slice(0, 10);

export async function stats(fromISO: string, toISO: string) {
  const sb = db();
  const [{ data: orders }, { data: items }, { count: products }, { data: vars }, { count: customers }, { data: custNew }] = await Promise.all([
    sb.from('orders').select('id,number,name,total,status,payment_status,payment_method,created_at').gte('created_at', fromISO).lte('created_at', toISO).order('created_at', { ascending: false }).limit(20000),
    sb.from('order_items').select('name,qty,total,order:orders!inner(created_at,status)').gte('order.created_at', fromISO).lte('order.created_at', toISO).limit(50000),
    sb.from('products').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    sb.from('product_variants').select('product_id,stock'),
    sb.from('customers').select('id', { count: 'exact', head: true }),
    sb.from('customers').select('created_at').gte('created_at', fromISO).lte('created_at', toISO),
  ]);
  const os = orders || [];
  const sold = os.filter((o: any) => !DONE.includes(o.status));
  const revenue = sold.reduce((n: number, o: any) => n + Number(o.total), 0);
  const byDay: Record<string, { rev: number; n: number }> = {};
  for (const o of sold) { const d = istDay(o.created_at); byDay[d] = byDay[d] || { rev: 0, n: 0 }; byDay[d].rev += Number(o.total); byDay[d].n++; }
  const best: Record<string, { qty: number; rev: number }> = {};
  let unitsSold = 0;
  for (const i of items || []) { if (DONE.includes((i as any).order.status)) continue; best[i.name] = best[i.name] || { qty: 0, rev: 0 }; best[i.name].qty += i.qty; best[i.name].rev += Number(i.total); unitsSold += i.qty; }
  const byStatus: Record<string, number> = {};
  for (const o of os) byStatus[o.status] = (byStatus[o.status] || 0) + 1;
  const stockByProduct: Record<string, number[]> = {};
  for (const v of vars || []) (stockByProduct[v.product_id] = stockByProduct[v.product_id] || []).push(v.stock);
  const outOfStock = Object.values(stockByProduct).filter((s) => s.every((x) => x <= 0)).length;
  return {
    revenue, orders: os.length, paidOrders: sold.length, aov: sold.length ? revenue / sold.length : 0, unitsSold,
    pending: os.filter((o: any) => ['order_placed', 'payment_confirmed', 'processing', 'preparing', 'ready'].includes(o.status)).length,
    upiToCheck: os.filter((o: any) => o.payment_status === 'verifying' && o.status !== 'cancelled').length,
    completed: os.filter((o: any) => o.status === 'delivered').length,
    products: products || 0, outOfStock, customers: customers || 0, newCustomers: (custNew || []).length,
    byDay, byStatus, best: Object.entries(best).sort((a, b) => b[1].qty - a[1].qty).slice(0, 8), recent: os.slice(0, 8),
  };
}
