---
type: finding
title: Checks
description: '`pnpm check` passes.'
date: "2026-12-21"
issue: 01MACDVGJNCS778ZD5TK4K5SA3
---

`pnpm lint` passes after running prettier on `src/cli/index.ts`. `pnpm exec vitest run --project server src/cli` passed 27 tests. I did not run the full suite. I did not run `pnpm cli` itself, because it would read the real `.env`. I ran the equivalent tsx command from a temp directory instead.
