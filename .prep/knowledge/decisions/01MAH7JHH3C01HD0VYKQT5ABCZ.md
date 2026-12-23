---
type: decision
title: Pasted markdown is read by the editor, only when it holds formatting
description: '`pasteMarkdown` acts when the clipboard has no HTML version, `parseNotes` accepts the text and it contains a heading, list, bold, italic or `[text](address)` link.'
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes-editor.ts
---

Everything else pastes as before, so plain words keep the formatting at the cursor and a bare address can still be put on selected text.
