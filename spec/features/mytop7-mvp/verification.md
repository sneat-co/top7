# Verification and launch gates

## Verified during implementation

- Go backend race tests and real Firestore emulator tests cover transaction contention, fixed seven-seat capacity, replacement/history, entitlement rejection, and allowlisted public HTTP responses. The public-member nomination link uses the public projection ID, while integrity checks retain a separate stored source ID.
- Shared HTTPS host tests cover existing Firebase authentication, current phone presence, disabled accounts, canonical Space membership, Contactius person validation and linked self-nomination rejection. Firebase Auth emulator tests exercise the actual host identity adapter.
- Astro public tests cover explicit routes, brand boundaries, cache policy, projection validation and JSON-LD script-termination escaping. Desktop methodology and mobile landing were reviewed in a browser.
- A real local Cloudflare Worker demonstrated cache MISS, HIT and expiry. Ordinary public HTML uses 180 seconds; a loopback-only test configuration exercises expiry quickly. HEAD cannot seed an empty GET response. Unavailable public records return 404 and no-store, without fabricated recognition.
- Ionic application tests passed 16/16 and runtime tests passed 4/4; lint and the production build passed. The committed Chromium integration journey uses real shared password sign-in, Contactius selection, HTTPS nomination writes, reload, replacement and removal, with independent Firestore emulator assertions for history and the member ledger. A provisional run passed using temporary local dependency fixes; this is not clean-package acceptance. No dependency patches or authentication-state injection were committed.

## Upstream dependency receipts

- Contactius PR #98 fixes Ionic modal property assignment to the existing contact selector. It is merged at `4acca294e1c5c2192970c70d7c9ef9d894f3f48b`; managed source-worktree cleanup completed. A published package receipt is still required before consumption.
- Sneat Libs already merged its selector return-value race fix in PR #85. The initially installed `@sneat/ui` package predates that fix. Sneat Libs PR #86 prepares its standard fixed-group patch release, Sneat Libs 0.27.12. On 2026-09-05 the founder explicitly approved both shared package releases and the shared login correction, with standing approval to improve and release shared libraries as needed. The final combined nomination E2E must use clean published packages; approval alone is not a registry receipt.

The combined production build passed, but the assembled local Worker exposed a blank app-shell response: an internal HTML asset redirect was converted to an empty HTTP 200. A forward fix and real assembled-worker regression are required before deployment. The feature target contains combined source at `5154e7c`; it is not complete. WB unexpectedly advanced a failed prepare receipt into feature-branch landing. Main was independently confirmed unchanged; sources and receipts remain retained. The process gap is recorded in Backstage as `prepare-recovery-must-not-cross-the-landing-boundary`.

These are local implementation receipts, not evidence that live payment, public publication or deployment is operational. The final combined Ionic/Contactius journey, exact target CI and remote landing receipts must be recorded before terminalizing the implementation effort.

## Launch gates

1. Connect the existing paymentus authority to a trustworthy Firebase member UID and subscription period end for EUR 7/year. No client-controlled entitlement, checkout-return inference or production test membership is permitted.
2. Operate recipient consent, exact-field publication approval, reporting, moderation and urgent cache purge. Public projection endpoints intentionally expose only approved records; there is no automatic publication on contact selection.
3. Verify Firebase phone verification and authorized production domains with an existing account. Phone control is not a guarantee of unique human identity; account/contact merges and later verification revocation need operational reconciliation.
4. Verify both Cloudflare deployments and the shared API host using exact deployed revisions, including the root-mounted Angular asset paths and cold auth links.
5. Publish and consume the approved shared login correction, “Sign in with your Sneat account.” Sneat Libs PR #88 contains the correction and its focused regression; final package and consumer receipts remain required before broad paid-member launch.

Public viewing and receiving recognition do not require paid membership. Nomination management requires eligibility. Existing Space members can read Space-owned nomination text and history; unpublished does not mean visible only to the nominator.

## Public deployment receipt — 5 September 2026

The public sites are deployed on Cloudflare from public source commit
`0b49f24d4f5d7c52fd77c9e874a28b47fb27b4da`. MyTop7.team also contains the
validated Ionic artifact from `c6cdb29d9a98f055aac3c403e0e524edcfc04f9e`.

- MyTop7.team Worker deployment: `197ce5eb-7132-48c0-8df0-1222194adf5a`.
- top7for.me Worker deployment: `08ac327e-29fd-4b73-8a40-7700158c28ba`.
- Homepage hero: free Pexels photograph by Mike Knibbs, with attribution and
  source receipt in `landings/assets/third-party-images.md`; no watermarked
  iStock asset is deployed.
- Both domains: HTTPS 200, correct branded SSR HTML/canonical, CSS, robots and
  secondary sitemap verified. MyTop7.team image, methodology and app shell 200.
- Public HTML headers: `s-maxage=180`, `CDN-Cache-Control: public, max-age=180`.
- Public DNS resolvers 1.1.1.1 and 8.8.8.8 see MyTop7.team; 1.1.1.1 sees
  top7for.me. Local negative DNS caching initially required curl `--resolve`
  against those verified Cloudflare addresses; browser live smoke remains pending.
- Final Ionic real persisted emulator journey: 1/1 passed (password login,
  contact selection, save, reload, replace, remove, history and ledger checks).
  Ionic lint/build and 20 tests passed with Sneat Libs 0.27.13.
- Public tests: 7/7; both brand builds zero diagnostics; assembled Worker
  regression 1/1 including app deep links, asset delivery and product boundaries.

Deployment is not completion of the full MVP. Live OAuth/phone verification,
paid membership provisioning, public consent/publication operations and the API
host release remain launch gates. Source branches are pushed but main integration
and cleanup remain pending audited WB recovery of a historical receipt conflict.

Live cache follow-up: Cloudflare initially overrode browser max-age to its default
14400 seconds on cached responses. Both Top7 zones now have `browser_cache_ttl=0`
(respect existing headers), confirmed by the settings API on 5 September 2026.
Subsequent live responses preserve `max-age=0, s-maxage=180`. A cold HEAD response
is intentionally not stored; GET is the cache-populating request.
