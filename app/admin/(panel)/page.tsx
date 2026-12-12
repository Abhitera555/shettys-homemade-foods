import Link from 'next/link';
import { stats } from '@/lib/stats';
import { db } from '@/lib/db';
import { rupee, statusName } from '@/lib/format';
import { razorpayConfigured, razorpayTestMode } from '@/lib/env';
import { Bars } from '@/components/admin/Charts';
import { getSettings } from '@/lib/settings';
import { readiness } from '@/lib/policy';
import { CacheButton } from '@/components/admin/CacheButton';

export const dynamic = 'force-dynamic';
export default async function Dashboard() {
  const now = new Date(), from = new Date(now.getTime() - 29 * 86400000);
  from.setHours(0, 0, 0, 0);
  const [s, all, act] = await Promise.all([
    stats(from.toISOString(), now.toISOString()),
    stats(new Date('2020-01-01').toISOString(), now.toISOString()),
    db().from('order_events').select('note,created_at,actor, order:orders(id,number)').order('created_at', { ascending: false }).limit(8),
  ]);
  const ready = readiness(await getSettings());
  const missing = ready.filter((r) => !r[0]);
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(from.getTime() + i * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10); return { d, v: s.byDay[d]?.rev || 0 }; });
  return (
    <>
      <h1 className="h">Dashboard</h1><p className="hsub">Last 30 days, with all-time totals underneath.</p>
      {!razorpayConfigured() && <p className="note">Online payments are off: Razorpay keys aren’t set yet. Customers can still order with cash on delivery or WhatsApp. See <Link href="/admin/payments">Payments</Link>.</p>}
      {razorpayConfigured() && razorpayTestMode() && <p className="note">Razorpay is in <b>test mode</b>: no real money is taken. Switch to live keys before launch (<Link href="/admin/payments">Payments</Link>).</p>}
      {missing.length > 0 && (
        <section className="card ready"><h2>Before applying for Razorpay live payments</h2>
          <p className="muted">Razorpay and the consumer rules need these on the website. Add them once in <Link href="/admin/settings">General settings</Link>; the Contact page, footer, invoices and all policy pages update automatically.</p>
          <ul>{ready.map(([ok, t, h]) => <li key={t} className={ok ? 'ok' : ''}>{ok ? '✓' : '○'} {ok ? t : <Link href={h}>{t}</Link>}</li>)}</ul>
          <p className="muted">Policy pages to give Razorpay: /about, /contact, /shop (pricing), /terms, /privacy-policy, /refund-policy, /shipping-policy.</p>
        </section>
      )}
      <div className="stats">
        <div className="stat"><span>Sales (30 days)</span><b>{rupee(s.revenue)}</b><small>All time {rupee(all.revenue)}</small></div>
        <Link href="/admin/orders" className="stat"><span>Orders (30 days)</span><b>{s.orders}</b><small>All time {all.orders}</small></Link>
        {all.upiToCheck > 0 && <Link href="/admin/orders?pay=verifying" className="stat warn"><span>UPI payments to check</span><b>{all.upiToCheck}</b><small>Customers say they paid</small></Link>}
        <Link href="/admin/orders?status=open" className={'stat' + (all.pending ? ' warn' : '')}><span>To prepare / send</span><b>{all.pending}</b><small>{all.completed} delivered all time</small></Link>
        <div className="stat"><span>Average order</span><b>{rupee(s.aov)}</b><small>{s.unitsSold} items sold</small></div>
        <Link href="/admin/products" className="stat"><span>Products live</span><b>{all.products}</b><small>&nbsp;</small></Link>
        <Link href="/admin/products" className={'stat' + (all.outOfStock ? ' warn' : '')}><span>Sold out</span><b>{all.outOfStock}</b><small>products with no stock</small></Link>
        <Link href="/admin/customers" className="stat"><span>Customers</span><b>{all.customers}</b><small>{s.newCustomers} new in 30 days</small></Link>
        <Link href="/admin/products/new" className="stat"><span>Quick action</span><b style={{ fontSize: 20 }}>+ Add product</b><small>&nbsp;</small></Link>
      </div>
      <div className="grid2">
        <section className="card"><h2>Sales, last 30 days</h2><Bars data={days} /></section>
        <section className="card"><h2>Best sellers (30 days)</h2>
          {s.best.length ? s.best.map(([n, v]) => <div className="hbar" key={n}><span>{n}</span><i style={{ width: `${Math.max(4, (v.qty / s.best[0][1].qty) * 45)}%` }} /><b>{v.qty} sold</b></div>) : <p className="muted">No sales yet.</p>}
        </section>
      </div>
      <div className="grid2">
        <section className="card"><h2>Recent orders</h2>
          {all.recent.length ? <ul className="olist">{all.recent.map((o: any) => <li key={o.id}><Link href={`/admin/orders/${o.id}`}><b>{o.number}</b> · {o.name}<span className="sub">{new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {statusName(o.status)}</span></Link><b>{rupee(o.total)}</b></li>)}</ul> : <p className="muted">No orders yet. Place a test order from the shop to see it here.</p>}
        </section>
        <section className="card"><h2>Recent activity</h2>
          {act.data?.length ? <ul className="timeline">{act.data.map((e: any, i: number) => <li key={i}>{e.order ? <Link href={`/admin/orders/${e.order.id}`}>{e.order.number}</Link> : null}: {e.note}<small>{new Date(e.created_at).toLocaleString('en-IN')} · {e.actor}</small></li>)}</ul> : <p className="muted">Nothing yet.</p>}
        </section>
      </div>
      <section className="card"><h2>Website cache</h2>
        <p className="muted" style={{ marginBottom: 10 }}>The shop keeps a copy of products, pages, gallery and settings so it loads fast and uses less database time. Saving in the admin updates it automatically. Use this only if a change made outside the admin isn’t showing.</p>
        <CacheButton />
      </section>
    </>
  );
}
