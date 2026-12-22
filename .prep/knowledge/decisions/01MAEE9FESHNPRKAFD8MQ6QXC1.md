---
type: decision
title: Tag chips and page headers wrap long names
description: Both chip classes and the PageHeader title block got `wrap-anywhere`.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/app/chip.ts
  - src/lib/components/app/page-header.svelte
  - src/lib/components/meals/tag-picker.svelte
---

The title block also got `min-w-0`, so the action buttons keep their place.
