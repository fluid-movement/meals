---
type: decision
title: Own and foreign navigations are told apart by the navigation type
description: The helper watches `navigating` from `$app/state`.
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
scope:
  - src/lib/url-filters.svelte.ts
---

A `goto` to the same page is its own; a link or back/forward to the same page replaces the requested filters and the typed text as soon as it starts. A new `goto('/search…')` or `goto('/surprise…')` elsewhere that can run while that page is open would be mistaken for an own one. `beforeNavigate` is not used, see the finding below.
