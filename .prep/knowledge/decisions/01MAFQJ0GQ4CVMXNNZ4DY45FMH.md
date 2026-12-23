---
type: decision
title: 'One slot list: SLOTS in plan-view.ts serves client, schema, history and import'
description: plan-view.ts is safe for client code, so the database schema, the history order and the import schema use the same list; the guard test for two lists is gone. A new slot needs a migration for the database check.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/plan-view.ts
supersedes:
  - 01MAC5BF14VCNJEK02KKVTKJMJ
---


