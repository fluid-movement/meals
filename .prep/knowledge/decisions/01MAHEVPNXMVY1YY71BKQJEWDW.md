---
type: decision
title: Page titles wrap inside a long word
description: A host has no spaces, so a long one could run off a phone screen.
date: "2026-12-23"
issue: 01MAHCQKPXZQ6R8JA98XMH4RSQ
scope:
  - src/lib/components/app/page-header.svelte
---

The title of `PageHeader` now has `wrap-anywhere`, which affects every page that uses it.
