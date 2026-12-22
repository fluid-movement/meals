---
type: decision
title: A failed or finished revalidation of another page is ignored
description: SERVED_FROM_CACHE and SERVED_FROM_NETWORK are recorded for any page, because they can arrive before the navigation finishes.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/lib/sw/page-freshness.ts
---

REVALIDATED only applies to the open page; when the user returns to the other page, its data request decides about the banner.
