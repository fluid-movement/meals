---
type: decision
title: Do not use `break-words` in app markup
description: All `break-words` classes are removed.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/routes/**
  - src/lib/components/**
---

They override the inherited `anywhere` with the weaker `break-word`, which still lets flex and grid items grow to the longest word. That alone caused the overflow on the meal page source card, in the duplicate alert and in the surprise result.
