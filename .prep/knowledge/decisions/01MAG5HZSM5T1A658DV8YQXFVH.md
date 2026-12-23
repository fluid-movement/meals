---
type: decision
title: The golden path checks for saved pages, not for cache names
description: After the logout, the newly registered worker opens `data-pages` when it activates, which creates an empty cache.
date: "2026-12-23"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - e2e/golden-path.e2e.ts
  - e2e/sw.ts
---

The old check for "no `data-*` cache" would depend on timing. It now checks that `/meals` was saved before the logout and that no page is saved after it. The helper `dataCaches` is gone.
