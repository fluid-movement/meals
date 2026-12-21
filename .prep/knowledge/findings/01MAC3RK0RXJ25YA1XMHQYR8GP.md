---
type: finding
title: The `sveltekitCookies` plugin ignores handler calls
description: It returns early when `ctx._flag === 'router'` (`better-auth/dist/integrations/svelte-kit.mjs`).
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
---

Any app code that goes through `auth.handler` has to copy `Set-Cookie` itself.
