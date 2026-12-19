---
format: https://specscore.org/feature-specification
status: Deprecated
---

# Feature: MyTop7.team scarce professional recognition

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/top7/spec/features/mytop7-mvp?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/top7/spec/features/mytop7-mvp?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/top7/spec/features/mytop7-mvp?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/top7/spec/features/mytop7-mvp?op=request-change) |
**Status:** Deprecated
**Source Ideas:** —

## Cancellation decision

Cancelled for the current direction on 5 September 2026 by the founder; both MyTop7.team and top7for.me are parked. Do not implement the historical acceptance criteria or launch gates without explicit revival approval. Preserve existing code and deployment receipts. See [idea cancellation reasoning](../../ideas/top7-platform.md#cancellation-decision--5-september-2026) and the [Backstage graveyard](https://github.com/sneat-co/backstage/blob/main/docs/graveyard/README.md).

## Summary

Seven active nominations per verified paid member, EUR 7 per year with unlimited changes.

## Problem

Unlimited endorsements are easy to distribute and hard to interpret. MyTop7.team makes professional appreciation a deliberate allocation of seven scarce seats, with visible provenance.

## Behavior

See [Product and architecture](architecture.md), [Implementation plan](implementation-plan.md) and [Verification and launch gates](verification.md). MyTop7.team is the flagship; top7for.me is secondary. Membership costs EUR 7/year and includes unlimited changes, never additional seats.

## Acceptance Criteria

- A visitor understands seven seats, free recognition, paid verified nomination, and can enter the app.
- An existing Sneat account selects a Contactius person and saves a contextual nomination after eligibility checks.
- Eight simultaneous additions across Spaces cannot create more than seven active nominations for one member.
- Replacement ends the old nomination and starts the new one atomically; history remains.
- Public SSR exposes only an explicit approved projection, never contact emails, phones or private context.
- Public successful HTML is cached for 180 seconds; errors and private APIs are not cached.
- The Ionic app supports cold links, pending states, cancellation, errors and refreshed persisted seats.
- No production fake payments, verification bypasses or fabricated public endorsements.

## Open Questions

- How will existing Stripe purchases be bound to a Firebase UID rather than email alone? This is a launch dependency, not permission to grant client-controlled entitlements.
- Who operates recipient consent/profile claims and public-content moderation? Until verified consent is recorded, nominations are not publicly published. Existing Space members can read Space-owned records under the platform rules.
- Phone verification proves control of a number, not unique human identity. Shared/recycled numbers, account merges and collusion require operational review.
- Confirm tax treatment, renewal/cancellation wording and provider fees for EUR 7/year before collecting real payments.
- Decide public historical-nomination visibility and retention after recipient erasure. MVP history is Space-visible and not publicly published.
- Which existing Space should onboarding suggest? MVP lets the member choose an existing Space; the account-wide seat guard prevents multiplication.

---
*This document follows the https://specscore.org/feature-specification*
