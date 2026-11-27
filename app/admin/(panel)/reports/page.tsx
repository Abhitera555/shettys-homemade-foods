import { stats } from '@/lib/stats';
import { rupee, statusName } from '@/lib/format';
import { Bars } from '@/components/admin/Charts';

export const dynamic = 'force-dynamic';
type P = { searchParams: Promise<{ from?: string; to?: string }> };
export default async function Reports({ searchParams }: P) {
  const sp = await searchParams;
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  const to = sp.to || today;
  const from = sp.from || new Date(new Date(to).getTime() - 29 * 86400000).toISOString().slice(0, 10);
  const s = await stats(new Date(from + 'T00:00:00+05:30').toISOString(), new Date(to + 'T23:59:59+05:30').toISOString());
  const n = Math.min(366, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1);
  const days = Array.from({ length: n }, (_, i) => { const d = new Date(new Date(from).getTime() + i * 86400000).toISOString().slice(0, 10); return { d, v: s.byDay[d]?.rev || 0 }; });
  const totalStatus = Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1;
  return (
    <>
      <div className="head"><div><h1 className="h">Reports</h1><p className="hsub">Paid and cash-on-delivery orders. Cancelled, refunded and unpaid orders are left out of sales.</p></div>
        <div className="acts"><a className="b g" href={`/api/admin/export?kind=orders&from=${from}&to=${to}`}>Export these orders (CSV)</a></div></div>
      <form className="tools" method="get">
        <label className="muted">From <input type="date" name="from" defaultValue={from} /></label>
        <label className="muted">To <input type="date" name="to" defaultValue={to} /></label>
        <button className="b p s" type="submit">Show</button>
        <a className="b g s" href={`?from=${today.slice(0, 8)}01&to=${today}`}>This month</a>
        <a className="b g s" href={`?from=${new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)}&to=${today}`}>Last 7 days</a>
      </form>
      <div className="stats">
        <div className="stat"><span>Sales</span><b>{rupee(s.revenue)}</b></div>
        <div className="stat"><span>Orders</span><b>{s.paidOrders}</b><small>{s.orders} including unpaid/cancelled</small></div>
        <div className="stat"><span>Average order</span><b>{rupee(s.aov)}</b></div>
        <div className="stat"><span>Items sold</span><b>{s.unitsSold}</b><small>{s.newCustomers} new customers</small></div>
      </div>
      <section className="card"><h2>Sales by day</h2><Bars data={days} /></section>
      <div className="grid2 even">
        <section className="card"><h2>Best-selling products</h2>
          {s.best.length ? <table className="tbl"><thead><tr><th>Product</th><th className="r">Sold</th><th className="r">Sales</th></tr></thead><tbody>{s.best.map(([nm, v]) => <tr key={nm}><td className="first">{nm}</td><td data-l="Sold" className="r">{v.qty}</td><td data-l="Sales" className="r">{rupee(v.rev)}</td></tr>)}</tbody></table> : <p className="muted">No sales in this period.</p>}
        </section>
        <section className="card"><h2>Orders by status</h2>
          {Object.entries(s.byStatus).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div className="hbar" key={k}><span>{statusName(k)}</span><i style={{ width: `${Math.max(4, (v / totalStatus) * 45)}%` }} /><b>{v}</b></div>)}
          {!Object.keys(s.byStatus).length && <p className="muted">No orders in this period.</p>}
        </section>
      </div>
    </>
  );
}
