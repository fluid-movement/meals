---
type: decision
title: The progress bar also shows while a page is loaded in full
description: '`navigating` is already over when a tap ends in a full load, and the page is `inert` then.'
date: "2026-12-23"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - src/routes/+layout.svelte
  - src/routes/layout.css
---

The installed app has no browser indicator, so `body[inert]` shows the same bar. It appears after 200 ms and is hidden from screen readers.
