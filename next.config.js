const isProd = process.env.NODE_ENV === 'production';
const GA = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const PLAUSIBLE = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

// Content-Security-Policy. Next.js injects inline bootstrap scripts, so script-src needs
// 'unsafe-inline' unless you switch every page to per-request nonces (which makes all pages
// dynamic and uncacheable). Everything else is locked down, and third-party hosts are only
// allowed when the matching analytics env var is set.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${GA ? ' https://www.googletagmanager.com' : ''}${PLAUSIBLE ? ' https://plausible.io' : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${GA ? ' https://www.googletagmanager.com https://*.google-analytics.com' : ''}`,
  "font-src 'self' data:",
  `connect-src 'self'${GA ? ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com' : ''}${PLAUSIBLE ? ' https://plausible.io' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const security = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ...(isProd ? [
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'Content-Security-Policy', value: csp },
  ] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,      // don't advertise the framework/version
  reactStrictMode: true,
  compress: true,
  images: { unoptimized: true }, // photos are saved in the sizes needed (public/img); avoids running the image optimiser (and its attack surface)
  // Browsers ask for this address by themselves when a page has not named its icon yet.
  async rewrites() { return [{ source: '/favicon.ico', destination: '/icon.png' }]; },
  // /api/* is not handled here: app/api/[...path]/route.js forwards it to the NestJS backend (API_URL).
  async headers() {
    // No blanket Access-Control-Allow-Origin: pages are same-origin only. The backend sends CORS
    // headers itself, and only for origins listed in its FRONTEND_URL / CORS_ORIGINS.
    return [
      { source: '/(.*)', headers: security },
      // Static brand assets: cache for a day, revalidate in the background.
      { source: '/:all*(png|ico|svg|webp|woff2)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      // Fonts never change under the same name: a new version of one gets a new file name.
      { source: '/fonts/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
module.exports = nextConfig;
