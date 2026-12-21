---
title: Add a styled error page for 404 and 500
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

**H5 (measured).** There is no `src/routes/+error.svelte`. `/definitely-missing`, `/plan/not-a-date` and `/meals/<bad-id>` render "404 / Diese Seite ist wohl schon aufgegessen." as plain unstyled text at the top of an empty app shell, with no heading style and no way back (`src/hooks.server.ts:40` supplies only the message).

Expected:
- Add `src/routes/+error.svelte` that renders inside the app shell using the existing `EmptyState` component (`src/lib/components/app/empty-state.svelte`): a status-specific lucide icon (no emojis), a German title and message from `src/lib/i18n/de.ts` (informal "du"), and a large primary button "Zum Plan" linking to `/plan` (shadcn `Button` with `href`, at least 44px tall).
- 404 and other statuses get different wording; for 5xx show a "Nochmal versuchen" action that reloads, using the existing unused `de.common.retry`. Remove `de.common.loading` if still unused afterwards.
- Set a German `<title>` via `svelte:head`.
- Mobile-first at 375px; works in light and dark theme via theme CSS variables.

## Open questions
