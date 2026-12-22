---
type: decision
title: Kept meal input lives in sessionStorage per form address and is read in an effect
description: The key is the form's path and query.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/meal-draft.ts
  - src/routes/meals/new/+page.svelte
  - src/routes/meals/[id]/edit/+page.svelte
---

An `$effect` on the address takes (reads and removes) it, so SSR and hydration never see it and a reused page component drops the previous address's draft. The fields are keyed on `form ?? draft`; a submit result wins over the draft.
