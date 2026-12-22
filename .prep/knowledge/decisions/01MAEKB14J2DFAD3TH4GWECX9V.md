---
type: decision
title: '`error.html` is self-contained and always shows the same wording'
description: No scripts, no app CSS or fonts, colours copied from `layout.css`, theme from `prefers-color-scheme` (the saved mode-watcher choice is not applied).
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
scope:
  - src/error.html
---

Wording mirrors `de.errorPage.serverTitle`/`serverText` and is duplicated because a static template cannot import `de.ts`. `%sveltekit.error.message%` is deliberately not shown, so a framework message in English never appears. Links: `/plan` and `href=""` (reload).
