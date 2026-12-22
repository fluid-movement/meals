---
type: decision
title: Error page wording depends on the status only
description: '`page.error.message` is never shown, so a framework message in English cannot appear.'
date: "2026-12-22"
issue: 01MACFTTVEK8NREWNKBWVCKG20
scope:
  - src/routes/+error.svelte
---

A bad meal id therefore shows the generic 404 text, not `de.meals.notFound`. There are three variants: 404, 5xx (with retry) and any other status. The content is capped at `max-w-3xl` because the shell drops its width limit under `/plan`.
