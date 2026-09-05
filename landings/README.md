# Top 7 public sites

One Astro SSR codebase serves two Cloudflare Workers. `TOP7_PRODUCT=mytop7` is the default and renders MyTop7.team. `TOP7_PRODUCT=top7forme` renders the smaller top7for.me acquisition surface. Each deployment has its own canonical origin and Worker configuration.

## Routes

MyTop7.team owns `/`, `/methodology`, `/privacy`, `/terms`, `/people/:id`, `/members/:id` and `/nominations/:id`. Only the known `/app`, `/login`, `/sign-in-from-email-link`, `/signed-out`, `/my` and `/space/*` routes may fall through to the root-mounted Ionic/Angular app. Existing JS, CSS and asset files are served before that route check. Unknown paths return 404 instead of an indexable app shell. top7for.me exposes only its landing and shared legal pages; it rejects the professional routes and never receives the Angular app.

The dynamic pages fetch the allowlisted HTTPS projections at `/v0/api4top7/public/{people|members|nominations}/{id}`. Response shapes and exact fields are validated before rendering. A person's response may include up to 100 received nominations as a bounded first read; this is independent of the seven seats each nominator can give, and `activeNominationCount` may be higher than the rendered first read. Missing or unapproved records return a truthful 404. Upstream failures and invalid JSON return 503. Both are `noindex` and `no-store`; private Contactius data is never used as a fallback.

The default API origin is the Sneat platform endpoint `https://api.sneat.cloud`. Local integration can override it with `PUBLIC_API_ORIGIN`. Fetches time out after four seconds and upstream response bodies are never forwarded to visitors.

## Edge caching

The Worker uses Cloudflare's Cache API for successful cookie-free public HTML GET requests. Cache keys retain the full origin, so the two brands cannot share HTML. Cached responses use a 180-second shared TTL, browser revalidation and a short stale-while-revalidate window. Errors, redirects, API responses, personalized responses and app routes are not cached. Ordinary changes become visible within three minutes; urgent removal requires an explicit Cloudflare cache purge.

`wrangler.expiry-test.jsonc` is a loopback-only runtime test configuration. It shortens the TTL to one second so a MISS, HIT and post-expiry MISS can be proven locally; the cache helper ignores that override for non-loopback hosts.

Analytics reuses the existing consent-aware Google Analytics adapter. Set `GA_MEASUREMENT_ID` as a Worker runtime value to emit `landing_view`, `public_profile_view`, `nomination_view` and `top7_signup_start` without page hydration or personal fields. Analytics remains completely off when the value is absent.

## Local development

From `landings/`, run `pnpm run build:landing`, then `pnpm exec wrangler dev --config wrangler.jsonc --port 4337 --ip 127.0.0.1` for the proven MyTop7.team Worker path. Use `wrangler.top7forme.jsonc` on another port for top7for.me. Set `PUBLIC_API_ORIGIN` while building when dynamic pages should call a compatible local API. A missing API intentionally renders 503 rather than sample recognition.

`pnpm run build:landing` verifies the SSR build. The full `pnpm build` also assembles the Ionic/Angular app into `dist/client` for the MyTop7.team Worker.

After the full build, run `pnpm run test:assembled`. It starts both Worker configurations on temporary loopback ports and verifies that `/app`, `/login` and `/space/work/top7` return the real Angular shell, every referenced JavaScript and CSS asset loads, app HTML remains `no-store` and `noindex`, unknown routes return 404, and top7for.me rejects professional and application routes.
