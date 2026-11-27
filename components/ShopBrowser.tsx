'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Product, Category, cardVariant } from '@/lib/shared';
import { ProductCard } from './ProductCard';
import { SearchIcon } from './icons';
import { waHref } from '@/lib/wa';

const PRICES: [string, string, number, number][] = [['all', 'Any price', 0, Infinity], ['u200', 'Under ₹200', 0, 199.99], ['200-500', '₹200 – ₹500', 200, 500], ['o500', 'Over ₹500', 500.01, Infinity]];

export function ShopBrowser({ products, categories, whatsapp, bizName }: { products: Product[]; categories: Category[]; whatsapp: string; bizName: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const [cat, setCat] = useState(sp.get('c') || 'all');
  const [q, setQ] = useState(sp.get('q') || '');
  const [sort, setSort] = useState(sp.get('sort') || 'best');
  const [price, setPrice] = useState(sp.get('p') || 'all');
  const [stockOnly, setStockOnly] = useState(false);

  useEffect(() => {
    const u = new URLSearchParams();
    if (cat !== 'all') u.set('c', cat); if (q) u.set('q', q); if (sort !== 'best') u.set('sort', sort); if (price !== 'all') u.set('p', price);
    const s = u.toString(); router.replace('/shop' + (s ? '?' + s : ''), { scroll: false });
  }, [cat, q, sort, price]); // eslint-disable-line

  const list = useMemo(() => {
    const t = q.trim().toLowerCase(), pr = PRICES.find((x) => x[0] === price) || PRICES[0];
    let r = products.filter((p) =>
      (cat === 'all' || p.category?.slug === cat) &&
      (!t || p.name.toLowerCase().includes(t) || (p.category?.name || '').toLowerCase().includes(t) || (p.short_desc || '').toLowerCase().includes(t)) &&
      p.variants.some((v) => v.price >= pr[2] && v.price <= pr[3]) &&
      (!stockOnly || p.variants.some((v) => v.stock > 0)));
    const price0 = (p: Product) => cardVariant(p).price;
    if (sort === 'lo') r = [...r].sort((a, b) => price0(a) - price0(b));
    else if (sort === 'hi') r = [...r].sort((a, b) => price0(b) - price0(a));
    else if (sort === 'new') r = [...r].sort((a, b) => b.created_at.localeCompare(a.created_at));
    else if (sort === 'az') r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    else r = [...r].sort((a, b) => Number(b.best_seller) - Number(a.best_seller) || a.sort - b.sort);
    return r;
  }, [products, cat, q, sort, price, stockOnly]);

  const counts = (slug: string) => products.filter((p) => slug === 'all' || p.category?.slug === slug).length;
  const catName = categories.find((c) => c.slug === cat)?.name;
  return (
    <>
      <div className="toolbar">
        <label className="search"><SearchIcon /><span className="sr">Search products</span>
          <input type="search" placeholder="Search laddus, pickles, masalas…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="sort"><span className="sr">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="best">Best selling</option><option value="new">Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="az">Name: A to Z</option>
          </select></label>
      </div>
      <div className="scroller chips" role="group" aria-label="Category">
        {[{ slug: 'all', name: 'All' } as any, ...categories].map((c) => (
          <button key={c.slug} type="button" className={'chip' + (cat === c.slug ? ' on' : '')} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name} <small>{counts(c.slug)}</small></button>
        ))}
      </div>
      <div className="filters" role="group" aria-label="Filters">
        <label><span className="sr">Price</span><select value={price} onChange={(e) => setPrice(e.target.value)}>{PRICES.map((p) => <option key={p[0]} value={p[0]}>{p[1]}</option>)}</select></label>
        <label className="chk"><input type="checkbox" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)} /> In stock only</label>
      </div>
      <p className="count">{list.length} product{list.length === 1 ? '' : 's'}{catName ? ` in ${catName}` : ''}</p>
      {list.length ? (
        <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} wa={waHref(whatsapp, `Hi ${bizName}, I would like to order ${p.name}`)} />)}</div>
      ) : (
        <div className="empty"><p>No products match your filters{q ? <> for “{q}”</> : null}.</p>
          <button type="button" className="btn ghost" onClick={() => { setQ(''); setCat('all'); setPrice('all'); setStockOnly(false); }}>Clear filters</button></div>
      )}
    </>
  );
}
