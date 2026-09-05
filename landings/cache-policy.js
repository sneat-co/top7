export const PUBLIC_TTL_SECONDS = 180;
const PUBLIC_PREFIXES = ['/people/', '/members/', '/nominations/'];
const PUBLIC_PATHS = new Set(['/', '/methodology', '/privacy', '/terms']);
const APP_PREFIXES = [
  '/app',
  '/login',
  '/sign-in-from-email-link',
  '/signed-out',
  '/space/',
  '/my',
];

export function isPublicPath(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return (
    PUBLIC_PATHS.has(path) ||
    PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
    path === '/robots.txt' ||
    isStaticAssetPath(path)
  );
}

export function isStaticAssetPath(pathname) {
  return (
    pathname.startsWith('/_astro/') ||
    pathname.startsWith('/images/') ||
    pathname === '/favicon.svg' ||
    /^\/sitemap.*\.xml$/.test(pathname)
  );
}

export function isAppPath(pathname) {
  return APP_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`),
  );
}

export function isProfessionalPublicPath(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return (
    path === '/methodology' ||
    PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix))
  );
}

export function cacheTtl(requestUrl, localOverride) {
  const host = new URL(requestUrl).hostname;
  if (
    (host === '127.0.0.1' || host === 'localhost') &&
    /^\d+$/.test(localOverride || '')
  ) {
    return Math.max(1, Math.min(180, Number(localOverride)));
  }
  return PUBLIC_TTL_SECONDS;
}

export function canCache(request, response) {
  return (
    request.method === 'GET' &&
    response.status === 200 &&
    (response.headers.get('content-type') || '').includes('text/html') &&
    !response.headers.has('set-cookie')
  );
}
