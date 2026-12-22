---
type: decision
title: Toggle variants and ToggleGroup context moved to .ts modules
description: The generated code exported `toggleVariants` and the ToggleGroup context helpers from component module scripts.
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/ui/toggle/**
  - src/lib/components/ui/toggle-group/**
---

Type-aware ESLint cannot resolve those through an import, which caused 20+ no-unsafe-* errors. They now live in `toggle/toggle-variants.ts` and `toggle-group/toggle-group-context.ts`; `toggle/index.ts` re-exports from the new file. The generated input-group button/input/textarea, pulled in by command, got a file-level `eslint-disable` for no-unsafe-argument/call with a reason, the same pattern as the existing input.svelte. Call sites type callback parameters explicitly (`(v: string)`, `(liked: boolean)`) for the same lint reason.
