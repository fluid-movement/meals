---
type: decision
title: Duplicate check runs only on create, and is skipped when `force=1`
description: '- The action returns `fail(409, { values, duplicates })`.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/routes/meals/new/+page.server.ts
---

- "Trotzdem speichern" is a second submit button (`name="force" value="1"`) in the same form, so the entered values are resubmitted unchanged.
- The "restore instead" button for an archived duplicate posts to `/meals/[id]?/restore` via `formaction`. That action redirects to the detail page.
