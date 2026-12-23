---
type: decision
title: Migrations work with the previous release, and a skipped one stops the start
description: Remove a column or table one release after its last use; an index may go at once. The start compares the journal dates with the recorded ones before migrate().
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - drizzle/**
  - src/lib/server/db/**
---

Deploys are rolling, so the old and the new release run side by side, and a rollback starts the old one on the new schema.

- A column or table that the previous release reads or writes is removed one release after its last use. An index may go at once.
- Drizzle skips an entry that is older than the newest applied one. The start therefore compares the journal's `when` with the recorded `created_at` before `migrate()` and stops on a gap. Hashes are not compared, so a reformatted file does not block a start.
