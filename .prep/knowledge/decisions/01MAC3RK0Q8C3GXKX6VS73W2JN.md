---
type: decision
title: Login page renders without the app shell
description: The root layout renders only `children` when the path is `/login`.
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/routes/+layout.svelte
---

The nav needs a session. A route group would be a bigger restructure than this issue needs.
