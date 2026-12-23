---
type: decision
title: The load error is watched by an attachment, not `onerror`
description: For `onerror` on an `<img>`, Svelte's server output adds an inline `onerror="this.__e=event"`, which the CSP blocks.
date: "2026-12-23"
issue: 01MAFKTZPJ3G0EM0QWNYSA1TEF
scope:
  - src/lib/components/app/meal-thumb.svelte
---

The attachment listens for `error` and calls `decode()` on an image that had already failed before hydration.
