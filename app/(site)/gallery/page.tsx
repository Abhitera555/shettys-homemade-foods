import type { Metadata } from 'next';
import Link from 'next/link';
import { getGallery } from '@/lib/catalog';
import { Gallery } from '@/components/Gallery';
export const metadata: Metadata = { title: 'Gallery', description: 'Inside our kitchen: ingredients, preparation and packing.', alternates: { canonical: '/gallery' } };
type P = { searchParams: Promise<{ a?: string }> };
export default async function GalleryPage({ searchParams }: P) {
  const { a } = await searchParams;
  const all: any[] = await getGallery(false);
  const albums = [...new Map(all.filter((g) => g.album).map((g) => [g.album.slug, g.album])).values()];
  const items = a ? all.filter((g) => g.album?.slug === a) : all;
  return (
    <main className="wrap" style={{ paddingTop: 18, paddingBottom: 56 }}>
      <h1 className="ph1">Inside our kitchen</h1>
      <p className="psub">Ingredients, preparation and packing, from our kitchen to yours.</p>
      {albums.length > 1 && (
        <div className="scroller chips" role="group" aria-label="Albums">
          <Link className={'chip' + (!a ? ' on' : '')} href="/gallery" aria-current={!a ? 'page' : undefined}>All</Link>
          {albums.map((x: any) => <Link key={x.slug} className={'chip' + (a === x.slug ? ' on' : '')} href={`/gallery?a=${x.slug}`} aria-current={a === x.slug ? 'page' : undefined}>{x.name}</Link>)}
        </div>
      )}
      {items.length ? <Gallery items={items} /> : <div className="empty"><p>No photos here yet.</p></div>}
    </main>
  );
}
