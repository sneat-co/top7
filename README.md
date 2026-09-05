# Top7

**MyTop7.team** — Give credit where credit is due.

Seven seats for the people you would choose again. Verified paid members get
seven active professional nominations **in total**, across roles and Spaces.
Membership is **€7/year**, with **unlimited changes**. Nobody can buy an eighth
seat or pay to improve their own recognition. Public viewing and receiving a
nomination are free.

**top7for.me** is the secondary product: personal Top 7 lists across topics.
Both public brands share this repository and Astro infrastructure. Its broader
list and aggregation experience is future scope.

## Product specification

- [MyTop7.team Feature](spec/features/mytop7-mvp/README.md)
- [Product, architecture, privacy and future direction](spec/features/mytop7-mvp/architecture.md)
- [Implementation plan and verification](spec/features/mytop7-mvp/implementation-plan.md)
- [Shared platform idea](spec/ideas/top7-platform.md)

## Repository

| Path | Responsibility |
| --- | --- |
| `landings/` | Astro SSR public sites, metadata and short-lived public cache |
| `apps/top7-app/` | Angular/Ionic app composition with existing Sneat account and Contactius |
| `libs/extensions/top7/runtime/` | Private nomination management UI, extension ID `top7` |
| `backend/` | Go application logic, transactional seats/history and public projections |
| `spec/` | Durable SpecScore product decisions and implementation status |

The shared HTTPS host lives in `sneat-co/sneat-go/pkg/modules/top7` and binds
Firebase identity, Space membership and Contactius person authorization.
Clients never write Firestore. All nomination writes lock the member's single
seven-seat ledger transactionally, so changing Spaces cannot multiply capacity.

## Participation and launch status

Normal Sneat accounts remain valid. Top7 creation/replacement additionally
requires a linked verified phone and server-owned active paid membership.
Withdrawal remains possible without renewal. Nominations are visible within their Space, and are not published on the web unless a
trusted public projection records publication approval; selecting a private
contact is not consent to publish their data.

Payment activation reuses `paymentus/backend/subscriptions`; a trusted Firebase
UID binding and billing-period provisioning must be completed before live sales.
Missing entitlement denies nomination creation. This repository must never ship
an environment switch that grants production users pretend verification or paid
membership. Automated emulator tests are not live SMS/payment receipts.

See the Feature for remaining consent, moderation, claims, export and deletion
requirements. Until these operations and live entitlements are verified, treat
this as an MVP under implementation, not an open paid service.

## Top 7 browser integration

The primary Playwright journey requires the local Auth and Firestore emulators
for `demo-local-sneat-app` and the real Sneat API host at
`https://sneat-api.dev.localhost:4317`. It signs in through the shared password
form, creates and reloads a nomination, replaces it, removes it, and verifies
the persisted nomination history and private member ledger.

```sh
TOP7_EMULATOR_E2E=1 E2E_PORT=4427 \
NODE_EXTRA_CA_CERTS="$HOME/Library/Application Support/workbench/localhost-tls/localhost-root-ca.pem" \
pnpm exec playwright test \
  --config apps/top7-app-e2e/playwright.config.ts \
  apps/top7-app-e2e/src/nomination.integration.spec.ts \
  --project=chromium
```
