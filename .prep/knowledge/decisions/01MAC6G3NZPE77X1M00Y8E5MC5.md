---
type: decision
title: 'Backup shape: file-local ids'
description: A backup holds `categories[{id,name}]` and `tags[{id,name,category_id,aliases[]}]`.
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/import-export/schema.ts
  - src/lib/server/export.ts
---

Each meal has the agent fields plus `id`, `tag_ids`, `liked`, `archived_at` and `created_at`. It also holds `requests[{meal_id,note,requested_at}]` and `planned_items[{date,slot,meal_id,sort_order,note}]`. Timestamps are ISO strings. Export uses the database ids as the file-local ids. Inside a backup, meals use `tag_ids` instead of tag names, so the meaning of `tags` never depends on the file kind.
