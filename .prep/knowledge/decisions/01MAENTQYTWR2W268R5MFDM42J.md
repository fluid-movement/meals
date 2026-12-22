---
type: decision
title: Page freshness lives in its own module with injected browser access
description: The stale state per page, the page's own check and the message handling are in `createPageFreshness`.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/lib/sw/page-freshness.ts
  - src/lib/sw/client.ts
---

`client.ts` only wires worker messages, focus and navigation to it, through one `watchFreshness` that replaces `watchCacheStatus` and `watchFocus`. The brief suggested keeping the map in `client.ts`; a separate module lets the server Vitest project test the rules without a browser, as `network-first.ts` already does.
