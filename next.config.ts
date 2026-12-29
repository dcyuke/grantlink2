import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Send browsers only the parts of the component library each page uses
  experimental: { optimizePackageImports: ["radix-ui"] },

  // Accounts were removed in December 2026. Send old links and bookmarks somewhere useful.
  async redirects() {
    return [
      { source: '/login', destination: '/search', permanent: false },
      { source: '/signup', destination: '/search', permanent: false },
      { source: '/dashboard/:path*', destination: '/search', permanent: false },
      { source: '/auth/:path*', destination: '/search', permanent: false },
      { source: '/impact/import', destination: '/impact', permanent: false },
      { source: '/impact/data', destination: '/impact', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },
};

export default nextConfig;
