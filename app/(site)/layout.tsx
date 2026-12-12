import { getSettings } from '@/lib/settings';
import { getCategories, getFooterPages } from '@/lib/catalog';
import { dbConfigured } from '@/lib/env';
import { CartProvider } from '@/components/CartProvider';
import { Header, BackToTop } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { VideoPopup } from '@/components/VideoPopup';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (!dbConfigured()) {
    return (
      <main className="wrap" style={{ padding: '60px 20px', maxWidth: 640 }}>
        <img src="/img/logo.webp" alt="" width={72} height={72} />
        <h1 className="ph1">Almost ready</h1>
        <p className="psub">The shop is installed but not connected to its database yet. Add DATABASE_URL and SESSION_SECRET in Vercel → Settings → Environment Variables (see the README), then redeploy.</p>
      </main>
    );
  }
  const [s, cats, pages] = await Promise.all([getSettings(), getCategories(), getFooterPages()]);
  return (
    <CartProvider>
      <Header phone={s.business.phone} logo={s.business.logo} announcement={s.business.announcement} />
      {children}
      <Footer s={s} categories={cats} pages={pages} />
      <BackToTop />
      {s.popup.enabled && s.popup.video && <VideoPopup cfg={s.popup} />}
    </CartProvider>
  );
}
