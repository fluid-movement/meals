---
type: decision
title: A tap also applies text that is still waiting
description: A chip tap sends typed text or minutes along at once and stops the timer, so there is one request instead of two.
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
scope:
  - src/lib/url-filters.svelte.ts
---

When a reply arrives while the user is typing again, the inputs are left alone.
