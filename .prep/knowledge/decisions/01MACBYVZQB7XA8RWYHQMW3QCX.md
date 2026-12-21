---
type: decision
title: 'Failures are results, not exceptions; endpoint answers 200 `{ ok: false, reason }`'
description: '`fetchHtml`/`fetchMetadata` return `{ ok: false, reason }` for invalid_url, blocked, timeout, not_html, too_large, http_error, too_many_redirects, fetch_failed and parse_error.'
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
  - src/routes/api/metadata/+server.ts
---

The endpoint returns 400 only for a malformed request body. On failure the form shows a German info toast and leaves the URL as entered, so the meal can still be saved with the bare link. No rate limiting (it was optional).
