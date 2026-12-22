---
type: finding
title: Type-aware ESLint cannot type .svelte components imported through an index.ts
description: Props and module exports of `.svelte` files imported through `index.ts` come out as `any` or error types under the projectService lint.
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
---

svelte-check types them correctly. That is why existing call sites annotate callback parameters, and why `toggleVariants` and the ToggleGroup context had to move into .ts files.
