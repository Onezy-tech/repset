export async function GET(): Promise<Response> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '') || 'https://repset.in';

  const robotsTxt = `# Repset Robots.txt
# Updated: ${new Date().toISOString()}

# Default rules for all crawlers
User-agent: *
Allow: /

# Sitemap location
Sitemap: ${baseUrl}/sitemap.xml

# Disallow admin and internal routes
Disallow: /api/
Disallow: /*/admin/
Disallow: /*/staff/
Disallow: /*/member/
Disallow: /superadmin/
Disallow: /redirect/
Disallow: /invitations/
Disallow: /subscription/dashboard/
Disallow: /qr/check-in/

# Disallow authentication pages
Disallow: /sign-in/
Disallow: /sign-up/

# Disallow status pages
Disallow: /gym/pending
Disallow: /gym/closed
Disallow: /gym/suspended
Disallow: /gym/register/denied

# Allow registration pages (important for SEO)
Allow: /gym/register$
Allow: /gym/register-quick$

# Crawl delay (be nice to servers)
Crawl-delay: 1

# Googlebot specific rules
User-agent: Googlebot
Allow: /
Disallow: /api/
Disallow: /*/admin/
Disallow: /*/staff/
Disallow: /*/member/
Disallow: /superadmin/
Crawl-delay: 0

# Bingbot specific rules
User-agent: Bingbot
Allow: /
Disallow: /api/
Disallow: /*/admin/
Disallow: /*/staff/
Disallow: /*/member/
Disallow: /superadmin/
Crawl-delay: 1`

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
