---
type: decision
title: What overwrite replaces
description: Overwrite replaces the name, all scalar fields (fields missing from the file become NULL), the URLs and the tags with the file's values.
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/server/import.ts
---

`liked`, the archive state, requests and plan entries stay as they are. `external_id` is only set when the file has one.
