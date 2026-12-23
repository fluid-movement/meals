---
type: decision
title: The hidden input holds the original text; the textarea is used until the editor is there
description: A hidden input keeps line endings as they are, which a textarea does not.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/components/meals/notes-field.svelte
---

If the editor cannot load, the textarea simply stays. If the textarea had the focus, the editor takes it over.
