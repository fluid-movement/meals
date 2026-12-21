---
type: finding
title: Regenerating needs the whole `drizzle/` folder removed
description: If only the `.sql` and meta files are deleted, `drizzle-kit generate` fails with ENOENT on `meta/_journal.json`.
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
---

I ran `rm -rf drizzle && drizzle-kit generate --name init`, which produced one `0000_init.sql` that includes the two indexes from the old `0001`. A second `drizzle-kit generate` reports "No schema changes".
