'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, useUI } from '@/components/admin/ui';
import { uploadFile } from '@/components/admin/upload';

const blank = { name: '', slug: '', category_id: '', short_desc: '', description: '', ingredients: '', storage: '', best_before: '', shipping_info: '', tag: '', images: [] as string[], status: 'published', featured: false, best_seller: false, new_arrival: true, seo_title: '', seo_description: '' };

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();
  const { toast } = useUI();
  const [p, setP] = useState<any>(isNew ? blank : null);
  const [vs, setVs] = useState<any[]>(isNew ? [{ label: '250 g', sku: '', price: '', mrp: '', stock: '' }] : []);
  const [cats, setCats] = useState<any[]>([]);
  const [errs, setErrs] = useState<any>({}); const [verrs, setVerrs] = useState<any>({});
  const [top, setTop] = useState(''); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false); const [ups, setUps] = useState(0);

  useEffect(() => { api('/api/admin/r/categories?per=200').then((r) => setCats(r.rows || [])); }, []);
  useEffect(() => { if (!isNew) api(`/api/admin/products?id=${id}`).then((r) => { if (r.ok) { setP(r.product); setVs(r.product.variants.map((v: any) => ({ ...v, mrp: v.mrp ?? '' }))); } else setTop(r.error); }); }, [id]); // eslint-disable-line
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);
  if (!p) return <p className="loading">{top || 'Loading…'}</p>;

  const set = (k: string, v: any) => { setP({ ...p, [k]: v }); setDirty(true); };
  const setV = (i: number, k: string, v: any) => { setVs(vs.map((x, j) => (j === i ? { ...x, [k]: v } : x))); setDirty(true); };
  const fld = (k: string, label: string, opts: { area?: boolean; hint?: string; ph?: string; wide?: boolean } = {}) => (
    <label className={'f' + (opts.wide || opts.area ? ' w' : '')}><span>{label}</span>{opts.hint && <small>{opts.hint}</small>}
      {opts.area ? <textarea rows={4} value={p[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={opts.ph} />
        : <input value={p[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={opts.ph} aria-invalid={errs[k] ? true : undefined} />}
      {errs[k] && <em>{errs[k]}</em>}</label>
  );

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setTop('');
    const r = await api('/api/admin/products', 'POST', { product: { ...p, id: isNew ? undefined : id }, variants: vs });
    setBusy(false);
    if (!r.ok) { setErrs(r.fields || {}); setVerrs(r.variants || {}); setTop(r.error); window.scrollTo(0, 0); return; }
    setDirty(false); setErrs({}); setVerrs({});
    toast(<>Saved {p.name}. <a href={`/product/${r.slug}`} target="_blank" rel="noopener">View in shop</a></>);
    if (isNew) router.replace(`/admin/products/${r.id}`); else { const x = await api(`/api/admin/products?id=${id}`); if (x.ok) { setP(x.product); setVs(x.product.variants.map((v: any) => ({ ...v, mrp: v.mrp ?? '' }))); } }
  }
  async function addFiles(files: FileList | null) {
    if (!files) return;
    const list = Array.from(files).slice(0, 12 - p.images.length);
    setUps((n) => n + list.length);
    const urls: string[] = [];
    for (const f of list) { const r = await uploadFile(f, 'products'); if (r.url) urls.push(r.url); else toast(r.error); setUps((n) => n - 1); }
    setP((x: any) => ({ ...x, images: [...x.images, ...urls] })); setDirty(true);
  }

  return (
    <form onSubmit={save} noValidate>
      <p className="muted"><Link href="/admin/products">Products</Link> / {isNew ? 'New' : p.name}</p>
      <div className="head"><h1 className="h">{isNew ? 'Add a product' : 'Edit product'}</h1>
        {!isNew && <div className="acts"><a className="b g s" href={`/product/${p.slug}`} target="_blank" rel="noopener">View in shop ↗</a></div>}</div>
      {top && <p className="err" role="alert">{top}</p>}
      <div className="grid2">
        <div>
          <section className="card"><h2>Photos</h2>
            <div className="pics">
              {p.images.map((s: string, i: number) => (
                <div className="pic" key={s + i}><img src={s} alt="" />
                  {i === 0 ? <span className="tag">Cover</span> : <button type="button" className="mk" onClick={() => { const a = [...p.images]; const [x] = a.splice(i, 1); a.unshift(x); set('images', a); }}>Make cover</button>}
                  <button type="button" className="x" aria-label={`Remove photo ${i + 1}`} onClick={() => set('images', p.images.filter((_: any, j: number) => j !== i))}>×</button></div>
              ))}
              {Array.from({ length: ups }).map((_, i) => <div className="pic busy" key={'u' + i} />)}
              {p.images.length < 12 && <label className="pic add"><input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} /><span>+</span>Add photos</label>}
            </div>
            {errs.images && <p className="err" style={{ marginTop: 10 }}>{errs.images}</p>}
            <p className="muted" style={{ marginTop: 8 }}>The first photo is the cover. Photos are resized automatically.</p>
          </section>
          <section className="card"><h2>Details</h2>
            <div className="fg c2">
              {fld('name', 'Product name', { wide: true, ph: 'e.g. Coconut Laddu' })}
              <label className="f"><span>Category</span><select value={p.category_id || ''} onChange={(e) => set('category_id', e.target.value)}><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              {fld('tag', 'Label on photo (optional)', { ph: 'e.g. Best seller, New' })}
              {fld('short_desc', 'Short description', { wide: true, ph: 'One line shown on the product card' })}
              {fld('description', 'Full description', { area: true })}
              {fld('ingredients', 'Ingredients', { area: true })}
              {fld('storage', 'Storage instructions', { area: true })}
              {fld('best_before', 'Best before', { ph: 'e.g. 30 days from packing' })}
              {fld('shipping_info', 'Shipping information (optional)', { ph: 'Leave empty to use the standard text' })}
            </div>
          </section>
          <section className="card"><h2>GST (for invoices)</h2>
            <p className="muted" style={{ marginBottom: 10 }}>Only needed once the business is registered for GST. Leave empty for now. Ask your CA for the right HSN code and rate.</p>
            <div className="fg c2">
              {fld('hsn', 'HSN code', { ph: 'e.g. 2106' })}
              <label className="f"><span>GST rate</span><select value={p.gst_rate == null ? '' : String(Number(p.gst_rate))} onChange={(e) => set('gst_rate', e.target.value === '' ? null : Number(e.target.value))}><option value="">Not set</option>{[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</select></label>
            </div>
          </section>
          <section className="card"><h2>Sizes, prices & stock</h2>
            <p className="muted" style={{ marginBottom: 10 }}>Customers choose a size before adding to cart. Stock goes down automatically when an order is confirmed.</p>
            {errs.variants && <p className="err">{errs.variants}</p>}
            <div className="vars">
              {vs.map((v, i) => {
                const e = verrs[i] || {};
                const inp = (k: string, label: string, ph = '', num = false) => (
                  <label className="f"><span>{label}</span><input value={v[k] ?? ''} placeholder={ph} inputMode={num ? 'decimal' : undefined} onChange={(ev) => setV(i, k, ev.target.value)} aria-invalid={e[k] ? true : undefined} />{e[k] && <em>{e[k]}</em>}</label>
                );
                return (
                  <div className="var" key={v.id || 'n' + i}>
                    <div className="vh">Size {i + 1}{vs.length > 1 && <button type="button" className="b dg s" onClick={() => { setVs(vs.filter((_, j) => j !== i)); setDirty(true); }}>Remove</button>}</div>
                    <div className="vg">{inp('label', 'Size', '250 g')}{inp('sku', 'SKU (optional)', 'SHF-COCO-250')}{inp('price', 'Price (₹)', '', true)}{inp('mrp', 'MRP (₹, optional)', '', true)}{inp('stock', 'Stock', '0', true)}</div>
                  </div>
                );
              })}
            </div>
            <button type="button" className="b g s" onClick={() => { setVs([...vs, { label: '', sku: '', price: '', mrp: '', stock: '' }]); setDirty(true); }}>+ Add size</button>
          </section>
        </div>
        <div>
          <section className="card"><h2>Visibility</h2>
            <div className="fg">
              <label className="f"><span>Status</span><select value={p.status} onChange={(e) => set('status', e.target.value)}><option value="published">Live in the shop</option><option value="draft">Draft (hidden)</option></select></label>
              <label className="chk"><input type="checkbox" checked={p.best_seller} onChange={(e) => set('best_seller', e.target.checked)} /> Best seller (home page)</label>
              <label className="chk"><input type="checkbox" checked={p.new_arrival} onChange={(e) => set('new_arrival', e.target.checked)} /> New arrival (“Fresh from the kitchen”)</label>
              <label className="chk"><input type="checkbox" checked={p.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured</label>
            </div>
          </section>
          <section className="card"><h2>Search engines (SEO)</h2>
            <div className="fg">
              {fld('slug', 'Web address', { hint: '/product/… Leave empty to make one from the name.' })}
              {fld('seo_title', 'SEO title', { hint: 'Leave empty to use the product name.' })}
              {fld('seo_description', 'SEO description', { area: true, hint: 'About 150 characters. Leave empty to use the short description.' })}
            </div>
          </section>
        </div>
      </div>
      <div className="savebar"><span className="dirty">{dirty ? 'Unsaved changes' : ''}</span><Link className="b g" href="/admin/products">Cancel</Link><button className="b p" type="submit" disabled={busy || ups > 0}>{busy ? 'Saving…' : ups ? 'Uploading photos…' : isNew ? 'Add product' : 'Save changes'}</button></div>
    </form>
  );
}
