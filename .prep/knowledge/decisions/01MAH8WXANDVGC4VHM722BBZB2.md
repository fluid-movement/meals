---
type: decision
title: The editor takes over only when its own output reads the same
description: One comparison replaces a list of special cases and also covers later Tiptap versions.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes-editor.ts
---

Spelling may differ (`*` or `-` for bullets, blank lines), content may not. Two lists directly after each other with different markers would be merged by the editor, so such notes stay in the plain field.
