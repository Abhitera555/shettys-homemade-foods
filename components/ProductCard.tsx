import Link from 'next/link';
import { Product, cardVariant, soldOut, LOW_STOCK } from '@/lib/shared';
import { rupee } from '@/lib/format';
import { AddButton, WaButton } from './AddButton';

export function ProductCard({ p, reveal = false, wa }: { p: Product; reveal?: boolean; wa: string }) {
  const v = cardVariant(p), out = soldOut(p);
  const tag = out ? 'Sold out' : v.stock <= LOW_STOCK ? 'Only a few left' : p.tag || '';
  const href = `/product/${p.slug}`;
  return (
    <article className={'pc' + (reveal ? ' reveal' : '') + (out ? ' soldout' : '')}>
      <Link className="im" href={href}><img src={p.images[0]} alt={p.name} loading="lazy" />{tag && <span className={'tag' + (out ? ' out' : '')}>{tag}</span>}</Link>
      <div className="bd">
        <span className="k">{p.category?.name || ''}</span>
        <h3><Link href={href}>{p.name}</Link></h3>
        <p className="d">{p.short_desc}</p>
        <div className="pr"><b>{rupee(v.price)}</b>{v.mrp && v.mrp > v.price ? <s>{rupee(v.mrp)}</s> : null}<small>· {v.label}</small></div>
        <div className="act">
          {out ? <Link className="add ghost" href={href}>View sizes</Link>
            : <AddButton line={{ variant_id: v.id, name: p.name, slug: p.slug, image: p.images[0], label: v.label, price: v.price }} />}
          <WaButton href={wa} label={`Order ${p.name} on WhatsApp`} />
        </div>
      </div>
    </article>
  );
}

export function FreshCard({ p, label }: { p: Product; label?: string }) {
  const v = cardVariant(p);
  return (
    <Link className="fr" href={`/product/${p.slug}`}>
      <span className="a"><img src={p.images[0]} alt="" loading="lazy" /></span>
      <span className="k">{label ? label + ' · ' : ''}{p.category?.name}</span>
      <h3>{p.name}</h3><b>{rupee(v.price)}</b>
    </Link>
  );
}
