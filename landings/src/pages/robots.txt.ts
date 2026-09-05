import type { APIRoute } from 'astro';
import { siteIdentity } from '../lib/site';
import { env } from 'cloudflare:workers';

export const GET: APIRoute = ({ request }) => {
  const site = siteIdentity(request, env.TOP7_PRODUCT as string | undefined);
  return new Response(
    `User-agent: *\nAllow: /\nSitemap: ${site.origin}/sitemap-index.xml\n`,
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  );
};
