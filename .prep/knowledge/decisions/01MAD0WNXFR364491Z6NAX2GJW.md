---
type: decision
title: link nulls references itself
description: linkUser nulls planned_item.cook_user_id and requested_meal.requested_by for the user in one transaction before moving them and deletes their sessions. deleteUser relies on FK ON DELETE SET NULL, which Postgres always enforces.
date: "2026-12-21"
scope:
  - src/cli/commands.ts
supersedes:
  - 01MAC4H5K3RPWMYA2473SN0816
---


