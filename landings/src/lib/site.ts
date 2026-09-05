export type Product = 'mytop7' | 'top7forme';

export interface SiteIdentity {
  product: Product;
  brand: string;
  origin: string;
  description: string;
}

export function siteIdentity(
  request: Request,
  runtimeProduct?: string,
): SiteIdentity {
  const host = new URL(request.url).hostname.toLowerCase();
  const product: Product =
    runtimeProduct === 'top7forme' ||
    host === 'top7for.me' ||
    host.endsWith('.top7for.me')
      ? 'top7forme'
      : 'mytop7';
  return product === 'top7forme'
    ? {
        product,
        brand: 'top7for.me',
        origin: 'https://top7for.me',
        description:
          'Make your personal Top 7 lists, then discover what rises when many individual choices come together.',
      }
    : {
        product,
        brand: 'MyTop7.team',
        origin: 'https://mytop7.team',
        description:
          'Give meaningful professional recognition with one of only seven active nominations.',
      };
}
