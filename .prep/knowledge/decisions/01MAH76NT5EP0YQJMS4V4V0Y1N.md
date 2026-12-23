---
type: decision
title: marked stays on the version @tiptap/markdown uses
description: '`marked` is `^17.0.6`, not 18.'
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - package.json
---

`@tiptap/markdown` depends on 17, so page and editor share one copy and read alike. Raise both together.
