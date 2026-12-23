---
type: decision
title: The page address is no longer passed to `parseMetadata`
description: It only served to resolve relative picture links.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
scope:
  - src/lib/server/metadata.ts
---

The fetch and its address checks are unchanged.
