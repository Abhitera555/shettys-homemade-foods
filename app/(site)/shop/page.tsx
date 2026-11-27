import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getProducts, getCategories } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { ShopBrowser } from '@/components/ShopBrowser';

export const metadata: Metadata = { title: 'Shop', description: 'Homemade laddus, pickles, masalas and snacks, made in small batches.', alternates: { canonical: '/shop' } };

export default async function Shop() {
  const [products, cats, s] = await Promise.all([getProducts(), getCategories(), getSettings()]);
  return (
    <main className="wrap" style={{ paddingTop: 18, paddingBottom: 56 }}>
      <p className="crumb"><Link href="/">Home</Link> / Shop</p>
      <h1 className="ph1">The pantry</h1>
      <p className="psub">Laddus, pickles, masalas and snacks, made in small batches.</p>
      <Suspense><ShopBrowser products={products} categories={cats} whatsapp={s.business.whatsapp} bizName={s.business.name} /></Suspense>
    </main>
  );
}
