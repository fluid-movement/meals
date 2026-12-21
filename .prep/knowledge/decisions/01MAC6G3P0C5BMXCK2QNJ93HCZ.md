---
type: decision
title: How tags are resolved
description: Tags go through `resolveTag`, so aliases count.
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/server/import.ts
---

A tag that does not resolve is created; a category given as `{name, category}` is found or created by its normalized name. An existing tag's category is never changed. The transaction-local helpers `ensureTag` and `ensureCategory` exist because `createTag` and `createCategory` take a `Db` and open their own transaction.
