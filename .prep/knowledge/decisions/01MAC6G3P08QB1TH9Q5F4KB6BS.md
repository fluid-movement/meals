---
type: decision
title: What counts as a duplicate and what counts as a conflict
description: 'Matching follows the dedupe order: `external_id`, else normalized name, else any normalized URL.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/server/import.ts
---

It runs against all meals of the household, archived ones included, and the oldest match wins. A matched row is a "conflict" when a scalar field (or the name compared normalized, or `external_id`) is non-empty on both sides with different values. Otherwise it is a "duplicate". Differences in URLs and tags never make a conflict, because merge only adds them.

A row that repeats an earlier row of the same file (same keys) is reported as a duplicate of that row and is skipped in every mode. Without this rule, the same file could change one meal twice or break the unique `external_id` index.
