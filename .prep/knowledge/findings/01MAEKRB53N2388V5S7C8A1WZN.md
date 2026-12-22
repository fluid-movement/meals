---
type: finding
title: SvelteKit trims stacks before handleError
description: Kit's `fix_stack_trace` rewrites `error.stack` along the cause chain and cuts trailing library frames.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
---

A nested query error whose frames are all library code therefore logs `stack: undefined` in the `[error]` entry, while Better Auth's entry for the same error still has the frames. Seen on the production build and confirmed in `@sveltejs/kit/src/runtime/server/sourcemaps.js`. It is not caused by the redaction.
