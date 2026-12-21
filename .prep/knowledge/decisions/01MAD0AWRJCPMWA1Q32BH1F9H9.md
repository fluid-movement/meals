---
type: decision
title: pg_trgm in the first migration, fuzzy match via `<%` with a connection-level threshold
description: '- **Migration:** `0000_init.sql` was regenerated, then `CREATE EXTENSION IF NOT EXISTS pg_trgm` was prepended by hand.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - drizzle/0000_init.sql
  - src/lib/server/name-match.ts
  - src/lib/server/db/index.ts
---

`unaccent` is not installed. The `meal_name_normalized_trgm_idx` GIN `gin_trgm_ops` index is in the schema.
- **Fuzzy match:** `folded <% name_normalized` (word_similarity), not an explicit `word_similarity(...) >= 0.3`. The function form cannot use the index.
- **Threshold:** every pool connection sets `-c pg_trgm.word_similarity_threshold=0.3` (`FUZZY_CONNECTION_OPTIONS` in name-match.ts, applied in `createDb`). A connection not made by `createDb` would silently use the default 0.6.
