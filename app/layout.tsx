import type { Metadata, Viewport } from 'next';
import './site.css';
import { getSettings } from '@/lib/settings';
import { env } from '@/lib/env';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: env.siteUrl ? new URL(env.siteUrl) : undefined,
    title: { default: s.seo.title, template: `%s — ${s.business.name}` },
    description: s.seo.description,
    icons: { icon: s.business.logo },
    openGraph: { type: 'website', siteName: s.business.name, title: s.seo.title, description: s.seo.description, images: s.seo.og_image ? [s.seo.og_image] : [], locale: 'en_IN' },
    twitter: { card: 'summary_large_image' },
  };
}
export const viewport: Viewport = { themeColor: '#7E2A25', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Gloock&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
