---
type: decision
title: CLI user delete and link also take the plan lock
description: Both write `planned_item`.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/cli/commands.ts
---

`user delete` now clears `cook_user_id` itself under the lock before Better Auth deletes the user, because the FK's `SET NULL` would update those rows without it.
