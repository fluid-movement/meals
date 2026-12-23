---
type: finding
title: Three existing tests described the old state and were adapted
description: '- `db.spec.ts` expected the trigram index; it now only checks that `pg_trgm` is there.'
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
---

- `migrate.spec.ts` expected exactly one migration; it now compares with the number of migration files.
- `meal-schema.spec.ts` expected a refusal for an address that is too long only when percent-encoded; it is now accepted, because `MAX_INDEXED_URL` is gone.

`search.spec.ts` is unchanged and passes.
