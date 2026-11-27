import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/cart', '/checkout', '/order'] }],
    sitemap: env.siteUrl ? `${env.siteUrl}/sitemap.xml` : undefined,
  };
}
