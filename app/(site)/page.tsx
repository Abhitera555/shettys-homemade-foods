import Link from 'next/link';
import { getSettings, waLink } from '@/lib/settings';
import { getProducts, getCategories, getGallery, getTestimonials, getBanners } from '@/lib/catalog';
import { ProductCard, FreshCard } from '@/components/ProductCard';
import { Gallery } from '@/components/Gallery';
import { Newsletter } from '@/components/Forms';
import { HeroSlides } from '@/components/HeroSlides';
import { ChatIcon, LeafIcon } from '@/components/icons';

export default async function Home() {
  const [s, products, cats, gallery, reviews, banners] = await Promise.all([
    getSettings(), getProducts(), getCategories(), getGallery(true), getTestimonials(), getBanners('home_hero'),
  ]);
  const h = s.home, biz = s.business;
  const wa = (name: string) => waLink(s, `Hi ${biz.name}, I would like to order ${name}`);
  const best = (products.filter((p) => p.best_seller).length ? products.filter((p) => p.best_seller) : products).slice(0, 8);
  const fresh = [...products].filter((p) => p.new_arrival).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  // same as the prototype: first best seller, then the first best seller from another category
  const floats = best.length ? [best[0], best.find((p) => p.category_id !== best[0].category_id) || best[1]].filter(Boolean) : [];
  const heroImages = banners.length ? banners.map((b: any) => ({ src: b.image, alt: b.title || h.hero_alt })) : [{ src: h.hero_image, alt: h.hero_alt }];
  const banner = banners[0] as any;

  const sections: Record<string, React.ReactNode> = {
    categories: cats.length > 0 && (
      <section className="sec" id="categories" style={{ paddingTop: 8 }} key="categories"><div className="wrap">
        <div className="sec-head"><h2>Shop by category</h2><Link className="link" href="/shop">See all</Link></div>
        <div className="scroller cats">
          {cats.map((c) => <Link key={c.id} className="cat" href={`/shop?c=${c.slug}`}><span className="c"><img src={c.image || '/img/logo.webp'} alt="" loading="lazy" /></span>{c.name}</Link>)}
        </div>
      </div></section>
    ),
    best: best.length > 0 && (
      <section className="sec tint" key="best"><div className="wrap">
        <div className="sec-head"><h2>Best sellers</h2><Link className="link" href="/shop">View all</Link></div>
        <p className="sub">Rolled and packed by hand in small batches.</p>
        <div className="grid">{best.map((p) => <ProductCard key={p.id} p={p} reveal wa={wa(p.name)} />)}</div>
      </div></section>
    ),
    new: fresh.length > 0 && (
      <section className="sec" key="new"><div className="wrap">
        <div className="sec-head"><h2>Fresh from the kitchen</h2><Link className="link" href="/shop?sort=new">More</Link></div>
        <div className="scroller">{fresh.map((p) => <FreshCard key={p.id} p={p} label="New" />)}</div>
      </div></section>
    ),
    story: (
      <section className="sec story" id="story" key="story"><div className="wrap">
        <div className="pic reveal"><img src={h.story_image} alt="" loading="lazy" /></div>
        <div className="reveal">
          <h2>{h.story_title}</h2>
          {String(h.story_body).split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          <Link className="btn gold" href="/shop">Taste the range</Link>
        </div>
      </div></section>
    ),
    why: h.why?.length > 0 && (
      <section className="sec" key="why"><div className="wrap">
        <div className="sec-head"><h2>Why families choose us</h2></div>
        <div className="why">{h.why.map((w: any, i: number) => <div className="reveal" key={i}><span className="i"><LeafIcon /></span><h3>{w.t}</h3><p>{w.d}</p></div>)}</div>
      </div></section>
    ),
    testimonials: reviews.length > 0 && (
      <section className="sec tint" key="testimonials"><div className="wrap">
        <div className="sec-head"><h2>Kind words</h2></div>
        <div className="scroller reviews">
          {reviews.map((r: any) => (
            <figure className="rv" key={r.id}>
              <span className="st" aria-label={`${r.rating} out of 5 stars`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
              <blockquote>{r.body}</blockquote>
              <figcaption>{r.name}{r.location ? `, ${r.location}` : ''}{r.verified ? ' · Verified buyer' : ''}</figcaption>
            </figure>
          ))}
        </div>
      </div></section>
    ),
    gallery: gallery.length > 0 && (
      <section className="sec" id="gallery" key="gallery"><div className="wrap">
        <div className="sec-head"><h2>Inside our kitchen</h2></div>
        <Gallery items={gallery.slice(0, 6) as any} />
      </div></section>
    ),
    newsletter: (
      <section className="sec" style={{ paddingTop: 0 }} key="newsletter"><div className="wrap">
        <div className="nl reveal"><div><h2>{h.newsletter_title}</h2><p>{h.newsletter_sub}</p></div><Newsletter /></div>
      </div></section>
    ),
  };

  return (
    <main>
      <section className="hero"><div className="wrap">
        <div>
          <p className="eyebrow rise">{h.hero_eyebrow}</p>
          <h1 className="rise d1">{banner?.title || h.hero_title}</h1>
          <p className="lead rise d2">{banner?.subtitle || h.hero_sub}</p>
          <div className="ctas rise d3">
            <Link className="btn primary" href={banner?.cta_url || '/shop'}>{banner?.cta_text || 'Shop now'}</Link>
            <a className="btn wa" href={waLink(s, `Hi ${biz.name}, I'd like to place an order`)}><ChatIcon />WhatsApp</a>
          </div>
        </div>
        <div className="hero-art rise d2">
          <HeroSlides images={heroImages} />
          {floats[0] && <Link className="float f1" href={`/product/${floats[0].slug}`} aria-label={floats[0].name}><img src={floats[0].images[0]} alt="" /></Link>}
          {floats[1] && <Link className="float f2" href={`/product/${floats[1].slug}`} aria-label={floats[1].name}><img src={floats[1].images[0]} alt="" /></Link>}
          <img className="hero-logo" src={biz.logo} alt="" />
        </div>
        <div className="trust"><span>Small batches</span><span>Traditional recipes</span><span>Order on WhatsApp</span><span>Carefully packed</span></div>
      </div></section>
      {(h.sections || []).filter((x: any) => x.on).map((x: any) => sections[x.key] || null)}
    </main>
  );
}
