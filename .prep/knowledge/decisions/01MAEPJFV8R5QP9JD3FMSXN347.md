---
type: decision
title: A stale like response stays silent
description: Only the latest tap toasts and resets `optimistic`.
date: "2026-12-22"
issue: 01MAEKBJVGVXGHCB57JWB2MNG3
scope:
  - src/lib/components/meals/like-button.svelte
---

An error from an older tap is ignored, as its success already was.
