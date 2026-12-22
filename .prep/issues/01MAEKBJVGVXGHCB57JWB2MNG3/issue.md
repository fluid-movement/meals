---
title: 'Forms during a server outage: keep the page and the input, show a message'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MAEK3D51Y4V0WK4FBMNTC7WH
tags:
  - svelte
priority: high
---

Submitting a form while the server answers 5xx or is unreachable replaces the open page with the error page, and typed input is lost. With the service worker's outage fallback (01MAEK3D51Y4V0WK4FBMNTC7WH) the cached page stays readable during an outage, so this is the next thing a user hits: the plan is visible, a tap on "add" or "remove" replaces it with the error page.

Cause: these submit handlers call `update()` for every result; for `result.type === 'error'` SvelteKit then shows the nearest error page (found by reading the code):
- `src/lib/components/plan/plan-form.ts` (`planForm`: all planner, wish and assign forms)
- `src/routes/tags/+page.svelte` (`submit`)
- `src/lib/components/meals/like-button.svelte`
- `src/routes/meals/+page.svelte` (restore)
- `src/routes/meals/new/+page.svelte`, `src/routes/meals/[id]/edit/+page.svelte`
- `src/routes/login/+page.svelte`

Expected: when a submit ends in an `error` result, `update()` is not called. The page, open dialogs and sheets and everything typed stay as they are, busy states end, and the German message from `actionErrorMessage` appears: as a toast, or inline in an open `/tags` dialog. The heart returns to the server's value. The user can submit again; nothing is retried automatically. Success, failure and redirect results behave as before.

`request-button.svelte` and the meal detail page already work this way and are the model.

Out of scope: queueing writes offline, the logout form, the undo toast (it posts with fetch and already shows a toast), any change to the service worker.

## Open questions
