import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct, getProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { ProductView } from '@/components/ProductView';
import { FreshCard } from '@/components/ProductCard';
import { env } from '@/lib/env';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: 'Product not found' };
  return {
    title: p.seo_title || p.name,
    description: p.seo_description || p.short_desc || undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.seo_title || p.name, description: p.seo_description || p.short_desc || undefined, images: [p.images[0]] },
  };
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const [p, all, s] = await Promise.all([getProduct(slug), getProducts(), getSettings()]);
  if (!p) notFound();
  const related = [...all.filter((x) => x.id !== p.id && x.category_id === p.category_id), ...all.filter((x) => x.id !== p.id && x.category_id !== p.category_id)].slice(0, 6);
  const ship = s.shipping;
  const shippingText = `${ship.prep_text} Delivery usually takes ${ship.default_eta}.${Number(ship.free_above) > 0 ? ` Free delivery on orders above ₹${ship.free_above}.` : ''}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.short_desc, sku: p.variants[0]?.sku || undefined,
    image: p.images.map((i) => (i.startsWith('http') ? i : (env.siteUrl || '') + i)), brand: { '@type': 'Brand', name: s.business.name },
    offers: p.variants.map((v) => ({ '@type': 'Offer', priceCurrency: 'INR', price: v.price, sku: v.sku || undefined, name: v.label,
      availability: v.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: (env.siteUrl || '') + `/product/${p.slug}` })),
  };
  return (
    <>
      <main className="wrap pdp-wrap">
        <p className="crumb"><Link href="/">Home</Link> / {p.category ? <><Link href={`/shop?c=${p.category.slug}`}>{p.category.name}</Link> / </> : <><Link href="/shop">Shop</Link> / </>}{p.name}</p>
        <ProductView p={p} whatsapp={s.business.whatsapp} bizName={s.business.name} shippingText={shippingText}
          maker={[`Made and packed by: ${s.business.legal_name || s.business.name}${s.business.address ? ', ' + s.business.address : ''}`, s.business.fssai ? `FSSAI Lic. No. ${s.business.fssai}` : '', `Customer care: ${s.business.phone}${s.business.email ? ', ' + s.business.email : ''}`].filter(Boolean).join('\n')} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      </main>
      {related.length > 0 && (
        <section className="sec tint"><div className="wrap">
          <div className="sec-head"><h2>You may also like</h2><Link className="link" href="/shop">Shop all</Link></div>
          <div className="scroller">{related.map((x) => <FreshCard key={x.id} p={x} />)}</div>
        </div></section>
      )}
    </>
  );
}
