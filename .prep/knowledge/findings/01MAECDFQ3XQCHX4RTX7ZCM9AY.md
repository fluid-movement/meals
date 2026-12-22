---
type: finding
title: '`shadcn-svelte add badge alert` needs a pty; with one it overwrote nothing'
description: '- **With stdin closed:** the CLI showed the "Ready to install" prompt and exited without installing.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

- **Through `expect`:** it installed only `ui/badge` and `ui/alert`. There was no overwrite prompt, because neither depends on other ui components.
- **Verified:** `diff -r` against a backup of `src/lib/components/ui` taken beforehand showed only the two new directories. `package.json` and `pnpm-lock.yaml` were byte-identical, and `tailwind-variants` is still `^3.3.1`.
- **Strings:** the generated files contain no English strings, so nothing needed to go into de.ts.
- **Formatting:** the files came out in double-quote style; I ran prettier on them.
