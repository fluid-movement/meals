---
type: decision
title: Removed strings
description: '`app.tagline`, `common.add`, `common.loading`, `plan.subtitle`, `requests.on`, `suggest.stripHint`, `search.noTags`, `search.effortUpTo`.'
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
scope:
  - src/lib/i18n/de.ts
---

All audit candidates plus `app.tagline`; no other key was unreferenced, before or after the merge.
