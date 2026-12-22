---
type: finding
title: Checks run
description: '- `pnpm check`: 0 errors.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

- `pnpm lint`: clean.
- `pnpm test:unit --run`: 39 files, 533 tests passed.
- `pnpm test:e2e`: 9 passed. The output lists auth, smoke, search, plan, sw-freshness and golden-path.e2e.ts.
- `rg 'h-12 rounded-full px-6 text-base|lg:size-' src`: no hits.
