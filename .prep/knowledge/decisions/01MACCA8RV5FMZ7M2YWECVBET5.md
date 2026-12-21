---
type: decision
title: Strip empty state
description: With no candidates the strip shows a short empty state linking to /meals/new ("Gericht anlegen") and /settings/data ("Importieren").
date: "2026-12-21"
issue: 01MABZ26CJN844P74ZB09AHHJR
scope:
  - src/lib/components/rediscover-strip.svelte
---

That is where the import UI lives. The same links are used on /surprise when the library is empty.
