---
type: decision
title: Filter parsing lives in shared `src/lib/search-filters.ts`
description: Pure parse/serialize of `q`, repeated `inc` and `exc`, `maxMinutes`, `effort` and `liked=1`, plus `nextTagState`, `tagStateOf` and `withTagState`.
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/search-filters.ts
---

The server load and the client both use it so the URL has one definition. If a tag id is in both `inc` and `exc`, include wins.
