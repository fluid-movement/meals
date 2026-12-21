---
type: decision
title: German folding changed to ae/oe/ue/ss
description: '`normalizeName` composes to NFC first, so a decomposed "a + ◌̈" also becomes "ae".'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/normalize.ts
---

It then lowercases, trims, collapses whitespace, maps ä→ae, ö→oe, ü→ue, ß→ss and strips remaining marks. As a consequence, "Käse" and "Kase" are no longer the same tag or duplicate suggestion; "Käse" and "Kaese" are. Specs were updated to match.
