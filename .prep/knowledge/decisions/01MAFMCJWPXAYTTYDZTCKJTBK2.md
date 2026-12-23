---
type: decision
title: 'All forms use submitForm: confirm first, then refresh, never update()'
description: One helper with three options handles every result; actions answer with fail and error or errors by field; focus and address stay.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/routes/**
  - src/lib/components/**
  - src/lib/submit-form.ts
supersedes:
  - 01MAESAFDZBEERZWAC7S2N43ZA
  - 01MAESD7400WJR34PYCMG3EQ5X
  - 01MAC5FZE4WJXRESPA7PH0RKBB
---

Nine hand-written callbacks differed in order and texts, lost the keyboard focus and moved the page to the action's address.

- Order: busy off, `onsuccess` and toast, refresh. The confirmation never waits for the refresh.
- Never SvelteKit's `update()`: it changes the address, resets the focus and can swap the page for the error page.
- `aria-busy` on the form blocks a second submit; a disabled button would lose the focus.
- After an error the page refreshes too, because the change may be stored although its answer was lost.
- An action answers `error` (a toast) or `errors` by field name. A form error lives in the form that was refused.
- After an action the focus stays in place (default O8, not confirmed by the user). If the partner deleted the item meanwhile: message, and the sheet closes (default O16, not confirmed by the user).
- Changes in part: 01MAD4575Z60BHB6XP81CGC2KG (forms are created on open instead of seeded by an effect) and 01MAEJSXPERJJQ635Z91J5AX44 (wording by status stays, new text for a lost answer), 01MAEJSXPC2QNNKMGQKZH2NNZP (the undo toast keeps its own request, but confirms before the refresh), 01MAESD73Q1P9JATZ9JM0D5DKY (the bindable `busy` goes).
