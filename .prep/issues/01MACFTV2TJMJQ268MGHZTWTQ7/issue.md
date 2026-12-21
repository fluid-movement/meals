---
title: Form accessibility and validation UX
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTT7Z79H87BZB5NSTRG7C
tags:
  - ui
---

**M8.**
- Error association: `src/lib/components/meals/meal-fields.svelte:226,279,297,317` render error ids (`meal-urls-error`, `meal-effort-error`, `meal-prep_minutes-error`, …) but only the name input (`:166`) sets `aria-describedby`; URL, effort and count inputs set only `aria-invalid` (`:207,294`). Expected: every field with an error message references it via `aria-describedby` (combined with any hint id, e.g. image hint at `:313`).
- Native validation: `required` on name inputs (`meal-fields.svelte:161`, `src/routes/tags/+page.svelte:194,229,328`) triggers browser bubbles in the browser's language. Expected: `novalidate` on these forms so the German server-side messages from `de.ts` are shown inline (keep `required` for semantics).
- Search Enter: `src/routes/search/+page.svelte:48-58,111-115` — Enter calls `clearTimeout` then `typed()`, which re-arms the 300ms debounce. Expected: Enter applies the query immediately. Add `enterkeyhint="search"` to search inputs and `enterkeyhint="done"`/`"next"` to number fields.
- Picker focus: `src/lib/components/plan/meal-picker-sheet.svelte:72-79` — bits-ui focuses the search field on open, opening the phone keyboard over a list meant for tapping. Expected: on open, focus the sheet title/content (`onOpenAutoFocus` → focus title) on touch/small screens; focus still returns to the trigger on close (currently fine).

**L1 (error messages).** `src/lib/components/meals/request-button.svelte:26` and `src/routes/meals/[id]/+page.svelte:41` show `de.meals.notFound` ("Dieses Gericht gibt es nicht (mehr)") for every failure. Expected: distinguish not-found from network/validation errors with specific German toasts.

German, informal "du", strings in `de.ts`; mobile-first at 375px; no emojis, lucide icons only.

## Open questions
