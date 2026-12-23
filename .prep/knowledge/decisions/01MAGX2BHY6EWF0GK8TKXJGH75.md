---
type: decision
title: '`normalizeName` breaks up long runs of combining marks'
description: A joiner after every 30 marks, as in Unicode's stream-safe format, makes it linear.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/normalize.ts
---

It is removed with the marks. Only a letter with more than 30 marks before its umlaut dots could fold differently, so stored names stay valid.
