'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, R } from '@/components/admin/ui';
import { statusName } from '@/lib/format';

export default function Customers() {
  const [q, setQ] = useState(''); const [rows, setRows] = useState<any[] | null>(null); const [sel, setSel] = useState<any>(null);
  useEffect(() => { const t = setTimeout(() => api('/api/admin/customers?q=' + encodeURIComponent(q)).then((r) => setRows(r.rows || [])), q ? 250 : 0); return () => clearTimeout(t); }, [q]);
  async function open(c: any) { setSel({ loading: true, c }); const r = await api('/api/admin/customers?id=' + c.id); setSel({ ...r, c }); }
  return (
    <>
      <div className="head"><div><h1 className="h">Customers</h1><p className="hsub">Everyone who has placed an order, by mobile number.</p></div><div className="acts"><a className="b g" href="/api/admin/export?kind=customers">Export CSV</a></div></div>
      <div className="tools"><input type="search" placeholder="Name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" /></div>
      <div className="grid2">
        <div className="card" style={{ padding: 8 }}>
          {!rows ? <p className="loading">Loading…</p> : !rows.length ? <p className="empty">No customers yet.</p> : (
            <table className="tbl"><thead><tr><th>Customer</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={c.id} className="click" onClick={() => open(c)}>
                  <td className="first"><span><span className="nm">{c.name}</span><span className="sub">{c.phone}{c.email ? ' · ' + c.email : ''}</span></span></td>
                  <td data-l="Orders">{c.orders}</td><td data-l="Spent">{R(c.spent)}</td>
                  <td data-l="Last order">{c.last_order_at ? new Date(c.last_order_at).toLocaleDateString('en-IN') : '—'}</td>
                </tr>))}</tbody></table>
          )}
        </div>
        <div>{sel && (
          <section className="card"><h2>{sel.c.name}</h2>
            <dl className="kv"><dt>Phone</dt><dd><a href={`https://wa.me/91${sel.c.phone}`} target="_blank" rel="noopener">{sel.c.phone}</a></dd>{sel.c.email && <><dt>Email</dt><dd>{sel.c.email}</dd></>}<dt>Since</dt><dd>{new Date(sel.c.created_at).toLocaleDateString('en-IN')}</dd></dl>
            {sel.loading ? <p className="loading">Loading…</p> : <>
              <h3 style={{ margin: '14px 0 6px', fontSize: 15 }}>Orders</h3>
              <ul className="olist">{(sel.orders || []).map((o: any) => <li key={o.id}><Link href={`/admin/orders/${o.id}`}>{o.number}<span className="sub">{new Date(o.created_at).toLocaleDateString('en-IN')} · {statusName(o.status)}</span></Link><b>{R(o.total)}</b></li>)}</ul>
              <h3 style={{ margin: '14px 0 6px', fontSize: 15 }}>Addresses</h3>
              {(sel.addresses || []).map((a: any) => <p key={a.id} className="muted">{a.house}, {a.street}{a.landmark ? `, ${a.landmark}` : ''}, {a.city} {a.pin}, {a.state}</p>)}
            </>}
          </section>
        )}</div>
      </div>
    </>
  );
}
