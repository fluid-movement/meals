---
type: finding
title: A wrong `t()` path is caught by `pnpm check`
description: '`src/lib/i18n/de.spec.ts` holds two `@ts-expect-error` lines.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
---

Setting the parameter back to `string` gave "Unused '@ts-expect-error' directive" (tried, then reverted). A floating promise in a temporary plain `.ts` file was still reported by eslint (file removed).
