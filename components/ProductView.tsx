'use client';
import { useState } from 'react';
import { Product, LOW_STOCK } from '@/lib/shared';
import { useCart } from './CartProvider';
import { ChatIcon } from './icons';
import { waHref } from '@/lib/wa';

const R = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const stockLabel = (s: number) => (s <= 0 ? 'Sold out' : s <= LOW_STOCK ? `Only ${s} left` : 'In stock');

export function ProductView({ p, whatsapp, bizName, shippingText, maker }: { p: Product; whatsapp: string; bizName: string; shippingText: string; maker: string }) {
  const { add, lines, ready } = useCart();
  const [flash, setFlash] = useState(false);
  const first = Math.max(0, p.variants.findIndex((v) => v.stock > 0));
  const [vi, setVi] = useState(first);
  const [q, setQ] = useState(1);
  const [img, setImg] = useState(0);
  const [open, setOpen] = useState(0);
  const v = p.variants[vi];
  const inCart = ready ? lines.find((l) => l.variant_id === v.id)?.qty || 0 : 0;
  const out = v.stock <= 0, allOut = p.variants.every((x) => x.stock <= 0);
  const maxQ = Math.max(1, Math.min(10, v.stock));
  const info: [string, string | null][] = [
    ['Description', p.description || p.short_desc], ['Ingredients', p.ingredients], ['Storage', p.storage],
    ['Best before', p.best_before], ['Shipping', p.shipping_info || shippingText],
    ['Product information', `Net quantity: ${v.label}\nCountry of origin: India\n${maker}\nPrices include all taxes.`],
  ].filter((x) => x[1]) as any;
  const wa = waHref(whatsapp, `Hi ${bizName}, I would like to order ${p.name} (${v.label}) × ${q}`);
  return (
    <div className="pdp">
      <div className="gal2">
        <div className="main"><img src={p.images[img]} alt={p.name} /></div>
        {p.images.length > 1 && (
          <div className="thumbs">{p.images.map((s, i) => (
            <button type="button" key={s + i} aria-label={`Show photo ${i + 1}`} aria-pressed={i === img} onClick={() => setImg(i)}><img src={s} alt="" /></button>
          ))}</div>
        )}
      </div>
      <div className="info">
        <span className="k">{p.category?.name}</span>
        <h1>{p.name}</h1>
        <p className="lead">{p.short_desc}</p>
        <div className="price"><b>{R(v.price)}</b>{v.mrp && v.mrp > v.price ? <><s>{R(v.mrp)}</s><span className="off">{Math.round((1 - v.price / v.mrp) * 100)}% off</span></> : null}<small>Inclusive of all taxes</small></div>
        <fieldset className="sizes"><legend>Choose a size</legend>
          {p.variants.map((x, i) => (
            <button type="button" key={x.id} aria-pressed={i === vi} className={x.stock <= 0 ? 'na' : undefined} onClick={() => { setVi(i); setQ(1); }}>
              <b>{x.label}</b><span>{R(x.price)} · {stockLabel(x.stock)}</span>
            </button>
          ))}
        </fieldset>
        {allOut ? (
          <div className="buy"><a className="btn dark big" href={waHref(whatsapp, `Hi ${bizName}, please let me know when ${p.name} is back in stock`)}>Ask on WhatsApp when it’s back</a></div>
        ) : (
          <div className="buy">
            <div className="qty">
              <button type="button" aria-label="Decrease quantity" disabled={q <= 1} onClick={() => setQ(q - 1)}>−</button>
              <span aria-live="polite">{q}</span>
              <button type="button" aria-label="Increase quantity" disabled={q >= maxQ} onClick={() => setQ(q + 1)}>+</button>
            </div>
            <button type="button" className={'btn big ' + (flash ? 'added' : 'primary')} disabled={out} onClick={() => { add({ variant_id: v.id, name: p.name, slug: p.slug, image: p.images[0], label: v.label, price: v.price }, q); setQ(1); setFlash(true); setTimeout(() => setFlash(false), 1600); }}>
              {out ? 'This size is sold out' : flash ? 'Added to cart ✓' : `Add to cart · ${R(v.price * q)}`}
            </button>
          </div>
        )}
        {inCart > 0 && <p className="incart" role="status">✓ {inCart} × {v.label} in your cart · <a href="/cart">View cart</a></p>}
        <a className="btn wa big" href={wa}><ChatIcon size={20} />Order this on WhatsApp</a>
        <div className="acc">
          {info.map(([t, d], i) => (
            <div key={t}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span>{t}</span><span aria-hidden="true">{open === i ? '−' : '+'}</span></button>
              {open === i && <p style={{ whiteSpace: 'pre-line' }}>{d}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
