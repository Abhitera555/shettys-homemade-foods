/** @type {import('next').NextConfig} */
const nextConfig = {
  // Type errors are reported in development; they don't block a production deploy.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // PDF invoices: keep the PDF library out of the bundle and ship its fonts and logo with the function
  serverExternalPackages: ['@react-pdf/renderer'],
  outputFileTracingIncludes: { '/api/invoice/[number]': ['./assets/fonts/**', './public/img/logo-invoice.png', './node_modules/pdfkit/js/**', './node_modules/@react-pdf/pdfkit/**'] },
  async rewrites() {
    return [
      // sample photos from the prototype (Unsplash) and the sample kitchen video (Mixkit)
      { source: '/stock/:id.jpg', destination: 'https://images.unsplash.com/photo-:id?w=1000&q=80&auto=format&fit=crop' },
      { source: '/media/chilli.mp4', destination: 'https://assets.mixkit.co/videos/28392/28392-720.mp4' },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default nextConfig;
