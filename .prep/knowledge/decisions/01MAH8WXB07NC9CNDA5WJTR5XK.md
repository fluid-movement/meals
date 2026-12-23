---
type: decision
title: A fixed-seed random test is committed
description: It writes 1,500 random documents, reads them back and compares words and formatting, in about 0.8 s.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes-editor.spec.ts
---

It needs no database or browser. Before committing it, three seeds of 12,000 documents each ran without a difference.
