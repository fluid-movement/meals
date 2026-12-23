---
type: decision
title: Notes are edited with Tiptap directly and read with marked; the user wants it simple
description: WYSIWYG field and rendered markdown, nothing more (user, 2026-12-23). No Edra or ShadEditor, no mdsvex, no own parser.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
---

The user, 2026-12-23: "lets not overengineer this. just make the notizen field into wysiwyg, and then render the markdown on the recipe view page. keep it simple."

- **Tiptap directly** (`@tiptap/core`, `starter-kit`, `markdown`) with a toolbar of our own buttons. shadcn-svelte has no editor; Edra and ShadEditor are built on Tiptap and bring tables, media, formulas and drag and drop.
- **`marked` for the page:** `@tiptap/markdown` uses it too, so the page and the field read a text the same way.
- **Not mdsvex:** it compiles files at build time.
- **No screen button, no ticks for now, no template** (the user's answers).
