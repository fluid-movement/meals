---
type: decision
title: The "Zurück" link of a meal leads to the filtered library
description: The browser's back button keeps the filters by itself, but the page's own link went to plain `/meals` (finding F3).
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/routes/meals/[id]/+page.svelte
---

It now uses the library address the user came from, also after editing the meal. From any other page, or after a full load, it is `/meals`. It is still a link, not browser history.
