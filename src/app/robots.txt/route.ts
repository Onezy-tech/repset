export async function GET(): Promise<Response> {
  const robotsTxt = `User-agent: *
Allow: /

# Sitemap
Sitemap: https://repset.com/sitemap.xml

# Disallow admin and internal routes
Disallow: /api/
Disallow: /*/admin/
Disallow: /*/staff/
Disallow: /*/member/
Disallow: /superadmin/
Disallow: /redirect/
Disallow: /invitations/

# Allow registration pages
Allow: /gym/register
Allow: /gym/register
Allow: /gym/register-quick`

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
    },
  })
}
