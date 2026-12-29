import type { MetadataRoute } from 'next'

// SEO/marketing crawlers that hit every page but send no visitors.
// Search engines (Google, Bing, DuckDuckGo) and AI assistants (ChatGPT,
// Perplexity, Claude) are still allowed: they send GrantLink real users.
const BLOCKED_BOTS = [
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'Bytespider',
  'PetalBot',
  'BLEXBot',
  'DataForSeoBot',
  'serpstatbot',
  'barkrowler',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // '/search?' covers filter combinations: near-endless URLs that each
        // cost a server render. Plain /search stays crawlable.
        disallow: ['/search?', '/api/', '/dashboard', '/admin', '/auth/', '/login', '/signup'],
      },
      {
        userAgent: BLOCKED_BOTS,
        disallow: '/',
      },
    ],
    sitemap: 'https://grantlink.org/sitemap.xml',
  }
}
