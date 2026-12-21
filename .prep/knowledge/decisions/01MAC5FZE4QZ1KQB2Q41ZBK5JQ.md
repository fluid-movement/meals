---
type: decision
title: like-button takes an `action` prop
description: It defaults to `?/toggleLike`.
date: "2026-12-21"
issue: 01MABZ26323R3A11TE7TRXRNM9
scope:
  - src/lib/components/meals/like-button.svelte
---

The archive list view passes `?archived=1&/toggleLike` so the redirect-free update keeps the view. The button shows an optimistic state until the enhance update finishes.
