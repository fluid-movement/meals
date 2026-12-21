---
title: Tags page error/dialog polish and a fixed time zone for request dates
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

**Tags page (audit MINOR).** `src/routes/tags/+page.svelte:66-70` and `:49`:
- A failed action both shows a toast and a persistent inline `form.error` banner that stays until the next submit. Expected: one error surface. Show errors inline in the open dialog (next to the field that failed) and use a toast only for errors of actions without a dialog; the banner clears when the dialog closes or the user edits the field.
- After success, `dialog = null` empties the dialog content before the close animation ends, because the content is rendered conditionally on `dialog`. Expected: keep the last dialog content rendered until the close animation finishes (e.g. separate `open` flag from the dialog payload, clear the payload on `onOpenChangeComplete`/after close).

**Requests date (audit MINOR).** `src/routes/requests/+page.svelte:17` uses `Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' })` without `timeZone`, so SSR (server zone, UTC) and hydration (viewer zone) can render different dates near midnight. Measured: Pacific/Kiritimati client vs Europe/Berlin server: SSR "21.12.2026", hydrated "22.12.2026", no warning. Expected: an explicit `timeZone: 'Europe/Berlin'` (or the app's configured household zone if one exists), ideally through a shared date formatting helper used by all `de-DE` formatters.

German UI with informal "du"; no emojis.

## Open questions
