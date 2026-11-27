'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api, useUI, R } from '@/components/admin/ui';

const LOW = 5;
const stockOf = (p: any) => { const s = (p.variants || []).map((v: any) => v.stock); return s.every((x: number) => x <= 0) ? 0 : s.some((x: number) => x <= LOW) ? 2 : 1; };

export default function Products() {
  const [list, setList] = useState<any[] | null>(null);
  const [q, setQ] = useState(''); const [f, setF] = useState('');
  const { toast, confirm } = useUI();
  const router = useRouter();
  const load = () => api('/api/admin/products').then((r) => setList(r.products || []));
  useEffect(() => { load(); }, []);
  const shown = useMemo(() => (list || []).filter((p) => {
    const t = q.trim().toLowerCase();
    if (t && !(p.name.toLowerCase().includes(t) || (p.category?.name || '').toLowerCase().includes(t) || p.variants.some((v: any) => (v.sku || '').toLowerCase().includes(t)))) return false;
    if (f === 'draft') return p.status === 'draft';
    if (f === 'out') return stockOf(p) === 0;
    if (f === 'low') return stockOf(p) === 2;
    if (f === 'best') return p.best_seller;
    return true;
  }), [list, q, f]);
  async function dup(p: any) { const r = await api('/api/admin/products?action=duplicate', 'POST', { id: p.id }); if (r.ok) { toast(`Copied ${p.name}. The copy is a draft.`); router.push(`/admin/products/${r.id}`); } else toast(r.error); }
  async function del(p: any) {
    if (!(await confirm({ title: `Delete ${p.name}?`, body: 'It disappears from the shop straight away. Past orders keep their details. To hide it for a while instead, set it to Draft.', yes: 'Delete product', danger: true }))) return;
    const r = await api(`/api/admin/products?id=${p.id}`, 'DELETE'); if (r.ok) { toast(`Deleted ${p.name}.`); load(); } else toast(r.error);
  }
  return (
    <>
      <div className="head"><div><h1 className="h">Products</h1><p className="hsub">{list ? `${list.length} products` : 'Loading…'}</p></div>
        <div className="acts"><a className="b g" href="/api/admin/export?kind=products">Export CSV</a><Link className="b p" href="/admin/products/new">+ Add product</Link></div></div>
      <div className="tools">
        <input type="search" placeholder="Search name, category or SKU" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <select value={f} onChange={(e) => setF(e.target.value)} aria-label="Filter"><option value="">All products</option><option value="out">Sold out</option><option value="low">Running low</option><option value="draft">Drafts</option><option value="best">Best sellers</option></select>
      </div>
      <div className="card" style={{ padding: 8 }}>
        {!list ? <p className="loading">Loading…</p> : !shown.length ? <p className="empty">No products match.</p> : (
          <table className="tbl"><thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th className="r"><span className="sr">Actions</span></th></tr></thead>
            <tbody>{shown.map((p) => {
              const s = stockOf(p), prices = p.variants.map((v: any) => Number(v.price));
              return (
                <tr key={p.id} className="click" onClick={(e) => { if (!(e.target as HTMLElement).closest('button,a')) router.push(`/admin/products/${p.id}`); }}>
                  <td className="first"><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img className="th" src={p.images?.[0] || '/img/logo.webp'} alt="" /><span><span className="nm">{p.name}</span><span className="sub">{p.category?.name || 'No category'} · {p.variants.length} size{p.variants.length === 1 ? '' : 's'}</span></span></span></td>
                  <td data-l="Price">{prices.length ? (Math.min(...prices) === Math.max(...prices) ? R(prices[0]) : `${R(Math.min(...prices))} – ${R(Math.max(...prices))}`) : '—'}</td>
                  <td data-l="Stock"><span className={'pill ' + (s === 0 ? 'out' : s === 2 ? 'low' : 'ok')}>{s === 0 ? 'Sold out' : s === 2 ? 'Running low' : 'In stock'}</span> <span className="sub" style={{ display: 'inline' }}>{p.variants.map((v: any) => `${v.label}: ${v.stock}`).join(', ')}</span></td>
                  <td data-l="Status">{p.status === 'draft' ? <span className="pill">Draft</span> : <span className="pill ok">Live</span>} {p.best_seller && <span className="pill info">Best seller</span>}</td>
                  <td className="r" style={{ whiteSpace: 'nowrap' }}><button type="button" className="b g s" onClick={() => dup(p)}>Duplicate</button> <button type="button" className="ib del" aria-label={`Delete ${p.name}`} onClick={() => del(p)}>✕</button></td>
                </tr>
              );
            })}</tbody></table>
        )}
      </div>
    </>
  );
}
