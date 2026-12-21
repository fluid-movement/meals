---
title: 'LikeButton: send the desired state instead of toggling, fix aria semantics'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACG9D04V2JTPGGG3CYZBDMA
tags:
  - svelte
priority: high
---

Audit LIKELY BUG 6. `src/lib/components/meals/like-button.svelte:20-25` sets `optimistic = !liked` at submit time, but the action in `src/lib/server/like-action.ts:11-19` toggles on the server. A fast double tap sends two toggles (net result: not liked) while the UI shows the state of the first tap. Combined with the stale `__data.json` bug (draft 01, symptom B) the heart flips on and back off.

Accessibility: `aria-pressed` is combined with a label that changes between "like" and "unlike" (`like-button.svelte:33-34`), so screen readers announce the change twice.

**Expected.**
- The form sends the desired state (`liked=1` or `liked=0`); the server action sets that state idempotently (insert-or-ignore / delete), scoped to the user's household. Sending the same value twice leaves the same result.
- The optimistic value is the desired state of the latest tap; after `update()` the button shows the server value, which matches the last tap.
- Fixed German label (e.g. "Gefällt mir"), state only via `aria-pressed`. Icon is the lucide heart (filled when pressed); no emojis. Tap target at least 44px.
- Works the same on `/meals` and `/meals/[id]`.

## Open questions
