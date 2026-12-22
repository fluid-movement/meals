---
type: finding
title: SvelteKit skips beforeNavigate while another navigation is running
description: In 3.5.3 `_before_navigate` in `client.js` calls the callbacks only when `is_navigating` is false.
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
---

So a `beforeNavigate` guard misses a link clicked while a filter request is pending, and the debounce timer could pull the user back. `navigating` is set for every navigation.
