---
type: finding
title: Saving from the editor was slow with long runs of spaces
description: My own clean-up expression took about 450 ms per change for 20,000 spaces in a row.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
---

Fixed in `src/lib/notes-editor.ts`; it now takes under 1 ms.
