---
type: decision
title: '`touch` and `icon-touch` sizes in the button tv(); default and icon unchanged'
description: '- `touch` = `h-11 gap-1.5 px-5 text-base`, with inline-icon padding of `pl-4`/`pr-4`.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/ui/button/button.svelte
---

- `icon-touch` = `size-11 pointer-fine:size-9`. It shrinks only for a mouse pointer, never by width, so iPads and touch laptops keep 44px.
- The base `rounded-4xl` (52px) already makes 44px buttons pills, so call sites dropped `rounded-full`.
- `press` stays at each call site: it is behaviour, not size.
- A few call sites keep a layout class (`w-full`, `flex-1`, `justify-self-start`, `-ml-3 px-3` on the back link, `px-8` on the big surprise roll button). The archived-list restore button keeps `h-full min-h-12` so it fills the row height.
- The former `h-12` buttons are now 44px instead of 48px, as the brief asked.
