---
type: decision
title: Wishes use HandHeart, likes use Heart
description: 'Before this change, the Hugeicons nav used a heart for "Wünsche" and the like button used a heart too: two concepts with the same icon.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/app/nav-items.ts
  - src/lib/components/meals/request-button.svelte
---

Wishes are now HandHeart everywhere (nav, request button, the requests empty state and the plan picker's wishes heading). Heart now means "liked" only.
