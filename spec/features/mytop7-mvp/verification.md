# Verification and launch gates

## Verified during implementation

- Go backend race tests and real Firestore emulator tests cover transaction contention, fixed seven-seat capacity, replacement/history, entitlement rejection, and allowlisted public HTTP responses. The public-member nomination link uses the public projection ID, while integrity checks retain a separate stored source ID.
- Shared HTTPS host tests cover existing Firebase authentication, current phone presence, disabled accounts, canonical Space membership, Contactius person validation and linked self-nomination rejection. Firebase Auth emulator tests exercise the actual host identity adapter.
- Astro public tests cover explicit routes, brand boundaries, cache policy, projection validation and JSON-LD script-termination escaping. Desktop methodology and mobile landing were reviewed in a browser.
- A real local Cloudflare Worker demonstrated cache MISS, HIT and expiry. Ordinary public HTML uses 180 seconds; a loopback-only test configuration exercises expiry quickly. HEAD cannot seed an empty GET response. Unavailable public records return 404 and no-store, without fabricated recognition.
- Ionic application tests passed 16/16 and runtime tests passed 4/4; lint and the production build passed. The committed Chromium integration journey uses real shared password sign-in, Contactius selection, HTTPS nomination writes, reload, replacement and removal, with independent Firestore emulator assertions for history and the member ledger. A provisional run passed using temporary local dependency fixes; this is not clean-package acceptance. No dependency patches or authentication-state injection were committed.

## Upstream dependency receipts

- Contactius PR #98 fixes Ionic modal property assignment to the existing contact selector. It is merged at `4acca294e1c5c2192970c70d7c9ef9d894f3f48b`; managed source-worktree cleanup completed. A published package receipt is still required before consumption.
- Sneat Libs already merged its selector return-value race fix in PR #85. The installed `@sneat/ui` package predates that fix. Sneat Libs PR #86 prepares its standard fixed-group patch release, Sneat Libs 0.27.12. Landing and publication await explicit approval after automatic approval review rejected the unfenced landing operation. The final combined nomination E2E must use clean published packages.

These are local implementation receipts, not evidence that live payment, public publication or deployment is operational. The final combined Ionic/Contactius journey, exact target CI and remote landing receipts must be recorded before terminalizing the implementation effort.

## Launch gates

1. Connect the existing paymentus authority to a trustworthy Firebase member UID and subscription period end for EUR 7/year. No client-controlled entitlement, checkout-return inference or production test membership is permitted.
2. Operate recipient consent, exact-field publication approval, reporting, moderation and urgent cache purge. Public projection endpoints intentionally expose only approved records; there is no automatic publication on contact selection.
3. Verify Firebase phone verification and authorized production domains with an existing account. Phone control is not a guarantee of unique human identity; account/contact merges and later verification revocation need operational reconciliation.
4. Verify both Cloudflare deployments and the shared API host using exact deployed revisions, including the root-mounted Angular asset paths and cold auth links.
5. Correct the shared login's inherited universal free/open-source claim before broad paid-member launch. The minimal proposed upstream copy is “Sign in with your Sneat account.” This upstream change is awaiting explicit authorization after automatic approval review rejected it as outside the Top7 scope.

Public viewing and receiving recognition do not require paid membership. Nomination management requires eligibility. Existing Space members can read Space-owned nomination text and history; unpublished does not mean visible only to the nominator.
