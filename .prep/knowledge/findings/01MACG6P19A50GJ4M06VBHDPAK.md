---
type: finding
title: 'LIKELY BUG 6: LikeButton is a non-idempotent toggle with optimistic UI'
description: 'Where: src/lib/components/meals/like-button.svelte:20-25, src/lib/server/like-action.ts:11-19.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

`optimistic = !liked` is captured at submit time, but the action toggles on the server. A fast double tap sends two toggles (net: unliked) while the UI shows the `liked` value from the first. The a11y semantics also conflict: `aria-pressed` is combined with a label that changes from "like" to "unlike" (line 33-34), which announces twice. Fix direction: send the desired state (`liked=1|0`) instead of a toggle, and use a fixed label.
