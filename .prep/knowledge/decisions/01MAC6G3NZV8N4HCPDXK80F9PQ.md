---
type: decision
title: File kinds are told apart by an optional `kind`
description: '`kind: "backup"` marks a full backup.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/import-export/schema.ts
  - src/lib/server/import.ts
---

A missing `kind` or `kind: "meals"` means the agent format, so the minimal `{format, version, meals}` from the decision is still valid. The two are combined with `z.discriminatedUnion('kind', …)`.
