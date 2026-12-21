---
type: decision
title: Icon size scale and markup conventions
description: '- **Sizes:** - `size-4` for inline text, legends and chips.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/**/*.svelte
---

- `size-3.5` for the `text-xs` meta lines in the day card.
  - `size-5` for section headings and icon-only buttons.
  - `size-6` for nav, list placeholders and the request and schedule buttons.
  - `size-12` to `size-16` for hero icons (empty state `size-14`, surprise die, login).
- **Icons inside `<Button>` with text:** use `data-icon="inline-start"` and no size class, per the shadcn-svelte rules.
- **All icons:** they carry `aria-hidden="true"` explicitly and take their colour from `currentColor`, with `text-primary` on headings.
