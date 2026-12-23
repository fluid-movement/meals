---
type: decision
title: Character set order
description: Header first, then a `<meta>` starting in the first 4096 bytes, then UTF-8.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

An unknown name in the header gives UTF-8 and does not fall back to the `<meta>`.
