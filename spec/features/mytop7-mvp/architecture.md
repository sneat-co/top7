# MyTop7.team product and architecture

## Founder decisions and positioning

MyTop7.team is the flagship. top7for.me is the exact secondary brand spelling. Both websites live in sneat-co/top7 and share deployment foundations, visual primitives and SEO. The extension ID is top7. Public content uses Astro SSR; authenticated contact workflows use Angular/Ionic and Contactius. Membership is EUR 7/year with unlimited nomination changes. There are seven available seats and zero to seven occupied seats: onboarding need not fabricate seven people. Everyone gets seven. Nobody gets eight. This limit is across all categories, lists and Spaces for a member.

Give credit where credit is due. Who are your Top 7? You don't pay to be recommended. Someone else pays to recommend you. Lead with people who made a professional difference and whom you would choose again. The dream-team question remains a complementary frame. Avoid popularity-contest, leaderboard and HR-software language.

Phone verification and payment raise the cost of abuse; neither proves excellence or absolute uniqueness. Recipients cannot buy placement. No subscription tier, advertising or recruiter payment can increase capacity or ranking. Changes are unlimited; history is retained and only current eligible nominations count.

## Existing architecture inspected

The extension template provides an Ionic composition root, Contactius runtime wiring, isolated runtime package, Go module and Astro landing. Contracts belong in sneat-ext-contracts when another extension consumes them; do not create a duplicate contact model or picker. CONTACTS_SELECTOR from @sneat/extension-contactus-contract opens the existing picker including person creation. The technical ID is contactus, the product capability is Contactius.

Sneat auth-ui already supplies Firebase phone verification using updatePhoneNumber on the current account, followed by forced ID-token refresh. Reuse it; do not create another identity or turn the entire platform phone-only. sneat-go hosts HTTPS endpoints and binds module ports; business/persistence logic belongs here in backend/. All application writes use these endpoints. Firestore client rules grant no writes.

The current payment implementation is paymentus/backend/subscriptions (the older sneat-payments catalog is not the complete current implementation). It supports product lines, checkout, signed webhooks, mode-separated entitlement storage and a provisioner. Existing entitlement identity is email/subscription/Space, not a trusted Top7 member UID with a term end. Reuse and extend that pipeline before activation; never infer payment from a return URL or client boolean.

IssueNumber.One has an Astro Cloudflare landing and its own app. Its current landing is static; Top7 intentionally uses SSR for dynamic recognition. Reuse deployment concepts without inheriting static-only behavior.

## Journeys and observable results

A: / explains scarce recognition and EUR 7/year. Methodology explains trust. A visitor can enter the Ionic app without a payment wall on public recognition. Empty public discovery truthfully explains that no publishable nominations exist.

B: app home selects a Space -> /space/:spaceType/:spaceID/top7 -> choose an empty seat -> Contactius picker (existing or new person) -> reason/context draft -> save. Saving requires existing Firebase login, linked verified phone and server-owned paid entitlement. Draft survives a recoverable error and auth transition. The resulting seat displays persisted recognition. Cancellation returns to the unchanged board.

C: board -> occupied seat -> replace -> choose person -> save. Old nomination receives endedAt, new nomination occupies that seat in the same transaction. Remove archives without requiring renewal; it must always be possible to withdraw recognition. Competing edits return conflict and reload rather than silently overwriting.

D: public person/member/nomination link shows only publication-approved name, explanation and nominator provenance; recipient viewing is free. Join reuses the same Firebase account. Claim is a future verified flow, never an unverified ownership assignment. Sharing is user initiated; this iteration sends no unsolicited notifications.

E: direct HTTP request returns complete meaningful HTML, canonical and OpenGraph metadata without Angular hydration. Cache keys separate domains; successful public responses expire after 180 seconds. Updates appear within that window. Private responses, errors, redirects and authentication responses are no-store.

## Data model and invariants

All domain records belong under /spaces/{spaceID}/ext/top7/. A global per-Firebase-UID coordination document at /ext/top7/members/{uid} (the existing system-extension namespace) stores only the binding to the member's nomination Space and fixed seven seat references (infrastructure constraint, not a second per-user contact directory). It is locked in the same transaction as nomination changes. A member cannot gain capacity by changing Spaces. Trusted entitlement/phone state is checked server-side.

Nomination: opaque ID, spaceID, member UID, seat 1..7, Contactius contact ID, explicit display name, reason, relationship, role/tags, createdAt, endedAt, public projection reference and revision. Private work context stays private. Active seat references determine current state; history has endedAt. Replacement creates a new immutable historical segment; use expected nomination ID to prevent lost updates. Avoid count-only increments and query-then-write races. Duplicate recipient in one member board is rejected. Implementation decision: reject a Contactius contact linked to the nominator's own Firebase UID, to support the recipient-cannot-buy-placement principle. Unlinked aliases cannot be resolved by names; claiming/moderation must reconcile them. Exact contact IDs do not resolve cross-space person identity; person resolution/merges must eventually use Contactius authority and must never auto-merge by display name.

Eligibility: paidUntil in the future, active server-owned membership, linked Firebase phone, nonanonymous account. Capacity is a constant 7, not an entitlement field. An expired membership cannot create or replace; withdrawal remains available. Public counts must exclude expired/revoked eligibility even before a projection repair job. Live/test payment state is separated. Account merge must reconcile both seat sets before issuing the surviving identity's allowance.

Public projection: allowlisted public person ID/name, nominator public ID/name, reason specifically approved for publication, professional tags explicitly approved, timestamps and active eligibility expiry. Never serialize Contactius records, phone, email, private company notes or raw auth claims. Missing approval is private by default. Names are not unique identity; use opaque URL IDs, optional vanity slugs later. A profile claim requires proof and cannot be inferred from a shared name or LinkedIn URL.

## Backend and public architecture

Go owns transactional writes and queries; sneat-go binds Firebase authentication, DB and contact/Space membership ports. No separate Cloudflare write backend. Public Astro fetches the allowlisted public HTTPS endpoint. Angular uses SneatApiService. Firestore remains the durable store with transactional seat allocation and historical documents. Tests must exercise the same transaction implementation, including concurrency.

One Astro project serves both host identities using a build-time product setting with two Cloudflare deployment targets. This shares layout, typography, SEO and cache middleware while preserving canonical origins. MyTop7.team has /, /methodology, /people/:id, /members/:id and public recognition paths. top7for.me initially has a coherent landing only. No empty role/location doorway pages. Dynamic sitemap must include meaningful publication-approved pages only; seed with useful static pages. Use ProfilePage/Person only for real profiles, never fabricated reviews or aggregate ratings. Social cards use restrained recognition copy.

Cloudflare SSR caching uses an explicit cache provider/Cache API, not an assumption that HTML Cache-Control automatically triggers CDN storage. Public successful HTML has a 180-second shared TTL, browser revalidation, no personalized fragments and no Set-Cookie. Cache lookup keys include the product host. Error pages are no-store and noindex. Emergency removal requires purge before TTL when operationally available; ordinary changes expire naturally. A recipient erasure workflow must purge all affected public URLs.

## Privacy and trust

Private from the public web is the default. Existing Firestore rules allow Space members to read /spaces/{spaceID}/**. Accordingly nomination text/history is visible within its Space, even when the HTTP board is member-owned. The UI must disclose this before selecting a Space or saving; do not promise only-you privacy. An only-me visibility mode requires a reviewed platform rules change and is not implied here. Publishing requires explicit recipient consent and nominator approval of the exact public fields; do not treat contact selection as consent. Retain consent provenance/version and provide withdrawal/reporting before general public launch. No emails/phones in public IDs, URLs, analytics or page metadata. Respect contact deletion and merging through upstream identity ports.

Record moderation needs: defamation, harassment, impersonation, spam, fake profiles, reporting, admin review and takedown. Public launch requires a staffed reporting destination and removal path. Export/deletion must cover private nominations, projections, claims and cached output; retention policy and applicable privacy notices need legal review. Do not present automated verification as a background check.

## Analytics and notifications

Use existing Sneat analytics adapter; do not add a vendor. Event names: landing_view, public_profile_view, nomination_view, top7_signup_start, phone_verification_start, phone_verification_complete, membership_start, seat_add_start, contact_selected, nomination_created, seat_replaced, nomination_shared, recipient_claim_start, recipient_claim_complete, recipient_becomes_member. No personal names, reason text, email, phone or contact IDs in event payloads. Only record successful mutations after server acknowledgement; consent rules follow the host.

Future recipient notification: Alex added you to their Top 7, with public/free viewing before paid CTA. Explicit sharing first; email delivery requires consent and duplicate suppression. Do not send removal notifications designed to cause anxiety. Consider notification when a nominee joins only with appropriate visibility.

## Ranking and strategic evolution

MVP counts unique currently eligible nominators, transparently. No opaque reputation score, purchased boosts or graph weighting. Roles and skills describe nominations/profiles, never another vote pool. Future recruiter value: find professionals others spent a scarce seat on; geography/skills and trusted-network searches. Revenue buys discovery tools, never placement. Relationship graph opportunities: mutual contacts, credible introductions, previous coworkers, second-order trust and shortest permitted introduction paths. Respect visibility and sample size throughout.

top7for.me models canonical Topic entities separately from personal ordered lists and derived aggregates. Many lists per person, each up to seven items, are possible; MyTop7.team's global seven-person constitution does not automatically apply. Future /cities/ireland, /cities/world, /books, /wines, /movies, /tools and /u/:username/:list. Start with a few curated topics and explicit aggregation rules; no general ontology framework now.

IssueNumber.One cross-promotion is links and optional clean events between compatible canonical topics: You selected the #1 issue — now rank your Top 7; You ranked seven — which ONE matters most? Map existing topic IDs deliberately rather than inventing shared taxonomy or database coupling. LinkedIn is an optional manually entered URL, never a lookup API dependency.

## Adjacent mechanics and differentiation

LinkedIn distinguishes skill endorsements from narrative recommendations ([official help](https://www.linkedin.com/help/linkedin/answer/a570102)). Reference checks provide context but limited public discoverability; talent marketplaces often optimize recruitment transactions; peer-recognition tools often emphasize workplace frequency. Our product hypothesis is that seven total seats plus paid verified provenance produces a more interpretable signal. This is an experiment, not a proven claim of ranking quality. Measure nomination completion, recipient comprehension and recipient conversion before investing in graph scoring.

Astro SSR and caching references: [on-demand rendering](https://docs.astro.build/en/guides/on-demand-rendering/), [route caching](https://docs.astro.build/en/guides/caching/), [Cloudflare adapter](https://docs.astro.build/en/guides/integrations-guide/cloudflare/).
