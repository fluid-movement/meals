---
type: finding
title: Lucide 1.94 renamed several icons
description: Under `@lucide/svelte/icons/*` there is no `trash-2`, `archive-restore`, `history` or `triangle-alert`.
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
---

The current names are `trash`, `archive-arrow-up`, `rotate-ccw-clock` and `triangle-exclamation-point`. I found this by listing `node_modules/@lucide/svelte/dist/icons`. Lucide's `Icon.svelte` also adds `aria-hidden` itself when no a11y prop is given, but the code sets it explicitly anyway.
