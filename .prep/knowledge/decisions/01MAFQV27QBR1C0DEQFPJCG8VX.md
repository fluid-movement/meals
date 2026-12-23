---
type: decision
title: Tags containing "&" pass the cheap filter
description: Any character of a type or name can be written as an entity, so `<script>` and `<meta>` tags with an `&` always go to the HTML parser, which decodes them.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

The 4096-character limit per tag still applies.
