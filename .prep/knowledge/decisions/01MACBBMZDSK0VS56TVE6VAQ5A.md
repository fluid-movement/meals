---
type: decision
title: Rules detect SvelteKit data redirects, so two of them are async
description: A signed-out `__data.json` returns 200 with `{"type":"redirect","location":"/login…"}`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/sw/rules.ts
---

Because of that, `isStorableResponse` and `shouldClearOnResponse` read JSON bodies and return `Promise<boolean>`. `isCacheableRequest` takes a third `origin` argument for the same-origin check. `/meals/new` is excluded from the `/meals/[id]` allowlist entry.
