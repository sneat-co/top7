import { defineMiddleware } from 'astro:middleware';
import {
  cacheTtl,
  canCache,
  isAppPath,
  isProfessionalPublicPath,
  isPublicPath,
  isStaticAssetPath,
} from '../cache-policy.js';
import { env } from 'cloudflare:workers';

export const onRequest = defineMiddleware(async ({ request, locals }, next) => {
  const url = new URL(request.url);
  const runtimeEnv = env as unknown as {
    TOP7_PRODUCT?: string;
    TOP7_LOCAL_CACHE_TTL_SECONDS?: string;
    ASSETS?: { fetch(request: Request): Promise<Response> };
  };
  if (isStaticAssetPath(url.pathname) && runtimeEnv.ASSETS) {
    return runtimeEnv.ASSETS.fetch(request);
  }
  if (
    runtimeEnv.TOP7_PRODUCT === 'top7forme' &&
    isProfessionalPublicPath(url.pathname)
  ) {
    return new Response('Not found', {
      status: 404,
      headers: {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }
  if (!isPublicPath(url.pathname)) {
    if (runtimeEnv.TOP7_PRODUCT === 'top7forme' || !runtimeEnv.ASSETS) {
      return new Response('Not found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    const asset = await runtimeEnv.ASSETS.fetch(request);
    if (asset.status !== 404) {
      const headers = new Headers(asset.headers);
      if ((headers.get('content-type') || '').includes('text/html')) {
        headers.set('Cache-Control', 'no-store');
        headers.set('X-Robots-Tag', 'noindex, nofollow');
      }
      return new Response(asset.body, {
        status: asset.status,
        statusText: asset.statusText,
        headers,
      });
    }
    if (!isAppPath(url.pathname)) {
      return new Response('Not found', {
        status: 404,
        headers: {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }
    const shell = await runtimeEnv.ASSETS.fetch(
      new Request(new URL('/index.app.html', url.origin), request),
    );
    if (shell.status !== 200) {
      return new Response('Application temporarily unavailable', {
        status: 503,
        headers: {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }
    const headers = new Headers(shell.headers);
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(shell.body, {
      status: 200,
      headers,
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return next();
  const cache = (caches as CacheStorage & { default: Cache }).default;
  const key = new Request(url.toString(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) {
    const headers = new Headers(hit.headers);
    headers.set('X-Top7-Cache', 'HIT');
    return new Response(request.method === 'HEAD' ? null : hit.body, {
      status: hit.status,
      headers,
    });
  }

  const rendered = await next();
  if (!canCache(request, rendered)) {
    const headers = new Headers(rendered.headers);
    headers.set('Cache-Control', 'no-store');
    return new Response(rendered.body, {
      status: rendered.status,
      statusText: rendered.statusText,
      headers,
    });
  }

  const headers = new Headers(rendered.headers);
  const ttl = cacheTtl(request.url, runtimeEnv.TOP7_LOCAL_CACHE_TTL_SECONDS);
  headers.set(
    'Cache-Control',
    `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${ttl === 180 ? 30 : 0}`,
  );
  headers.set('CDN-Cache-Control', `public, max-age=${ttl}`);
  headers.set('Vary', 'Accept-Encoding');
  headers.set('X-Top7-Cache', 'MISS');
  const response = new Response(rendered.body, {
    status: rendered.status,
    statusText: rendered.statusText,
    headers,
  });
  const cfContext = (
    locals as { cfContext?: { waitUntil(promise: Promise<unknown>): void } }
  ).cfContext;
  if (!cfContext)
    throw new Error('Cloudflare execution context is unavailable');
  cfContext.waitUntil(cache.put(key, response.clone()));
  return response;
});
