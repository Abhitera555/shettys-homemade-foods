'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, R } from '@/components/admin/ui';
import { ORDER_STATUSES, statusName, PAYMENT_STATUS } from '@/lib/format';

export default function Orders() {
  const router = useRouter();
  const [f, setF] = useState<any>({ q: '', status: '', pay: '', from: '', to: '', sort: 'new', page: 0 });
  const [d, setD] = useState<any>(null);
  useEffect(() => { const sp = new URLSearchParams(window.location.search); const st = sp.get('status'), pay = sp.get('pay'); if (st || pay) setF((x: any) => ({ ...x, ...(st ? { status: st } : {}), ...(pay ? { pay } : {}) })); }, []);
  useEffect(() => {
    const t = setTimeout(() => { const u = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)])); api('/api/admin/orders?' + u).then(setD); }, f.q ? 250 : 0);
    return () => clearTimeout(t);
  }, [JSON.stringify(f)]); // eslint-disable-line
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value, page: 0 });
  const exp = `/api/admin/export?kind=orders${f.from ? '&from=' + f.from : ''}${f.to ? '&to=' + f.to : ''}`;
  return (
    <>
      <div className="head"><div><h1 className="h">Orders</h1><p className="hsub">{d ? `${d.count} order${d.count === 1 ? '' : 's'}` : 'Loading…'}</p></div><div className="acts"><a className="b g" href={exp}>Export CSV</a></div></div>
      <div className="tools">
        <input type="search" placeholder="Order number, name, phone or PIN" value={f.q} onChange={set('q')} aria-label="Search orders" />
        <select value={f.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option><option value="open">Open (to do)</option>{ORDER_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select value={f.pay} onChange={set('pay')} aria-label="Payment"><option value="">Any payment</option>{Object.entries(PAYMENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input type="date" value={f.from} onChange={set('from')} aria-label="From date" /><input type="date" value={f.to} onChange={set('to')} aria-label="To date" />
        <select value={f.sort} onChange={set('sort')} aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="high">Highest value</option></select>
      </div>
      <div className="card" style={{ padding: 8 }}>
        {!d ? <p className="loading">Loading…</p> : !d.rows?.length ? <p className="empty">No orders match. New orders from the shop appear here straight away.</p> : (
          <table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>{d.rows.map((o: any) => (
              <tr key={o.id} className="click" onClick={() => router.push(`/admin/orders/${o.id}`)}>
                <td className="first"><span><span className="nm">{o.number}</span><span className="sub">{new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></span></td>
                <td data-l="Customer"><span><span className="nm">{o.name}</span><span className="sub">{o.city} {o.pin}</span></span></td>
                <td data-l="Total"><b>{R(o.total)}</b></td>
                <td data-l="Payment"><span className={'pill ' + (o.payment_status === 'paid' ? 'ok' : o.payment_status === 'failed' ? 'out' : o.payment_status === 'cod_due' ? 'info' : o.payment_status === 'verifying' ? 'low' : '')}>{o.payment_method === 'cod' && o.payment_status === 'cod_due' ? 'COD' : PAYMENT_STATUS[o.payment_status]}</span></td>
                <td data-l="Status"><span className={'pill st-' + o.status}>{statusName(o.status)}</span></td>
              </tr>))}</tbody></table>
        )}
      </div>
      {d && d.count > d.per && <div className="pager"><button className="b g s" disabled={f.page === 0} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button><span>Page {f.page + 1} of {Math.ceil(d.count / d.per)}</span><button className="b g s" disabled={(f.page + 1) * d.per >= d.count} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button></div>}
    </>
  );
}
