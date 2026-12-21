---
type: decision
title: The `user.household_id` foreign key is added by a post-generate patch
description: Better Auth's generator fails with "Model household not found in schema" if `references` names a table it does not own.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - scripts/patch-auth-schema.js
  - package.json (auth:schema)
  - src/lib/server/db/household.schema.ts
---

So the additionalField is declared as `type: 'string', required: true, input: false` with no reference. `pnpm auth:schema` then runs the generator, then `scripts/patch-auth-schema.js`, which adds `.references(() => household.id)` and fails loudly if the expected column line is missing, then prettier. `household` lives in its own module so `auth.schema.ts` can import it without a circular import; `schema.ts` re-exports it.
