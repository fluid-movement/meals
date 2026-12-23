---
type: finding
title: No other non-linear step found in the metadata path
description: '- `normalizeName` is reached in `suggestTags` and `metadata-tags.ts`, now only with names of at most 40 characters.'
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
---

- A prefilled meal name is not normalized while reading the page. On save, the 300-character limit applies before the duplicate lookup.
- `new URL()` on an image address normalizes the host. Hosts full of combining marks took at most 0.4 s for 2 MB in total, and very long ones are rejected at once.
