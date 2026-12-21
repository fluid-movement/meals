---
title: Replace native selects and hand-rolled controls with shadcn components
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACF3WDS2QAQSMDATJ6AGNB7
tags:
  - ui
---

Installed shadcn components are only button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea. `.agents/skills/shadcn-svelte/rules/forms.md:41-43` says dropdowns use `Select`. This issue first adds the missing components with the shadcn-svelte CLI (select, radio-group, toggle-group/toggle, badge, alert, collapsible), then replaces the hand-rolled versions. Adding and replacing stay in one issue.

**M1, native `<select>` (5 places).** Different radius (`rounded-md`), transparent background and focus ring from every Input; OS picker breaks the theme.
- `src/lib/components/meals/tag-picker.svelte:204-213` (new-tag category)
- `src/routes/tags/+page.svelte:235-240` (rename tag, category)
- `src/routes/tags/+page.svelte:262-273` (merge dialog survivor tag; no `name`, mutates local state via `onchange`)
- `src/routes/tags/+page.svelte:348-352` (merge category into …)
- hand-rolled `select` class const `src/routes/tags/+page.svelte:56` (remove)
- Expected: shadcn `Select` styled like `Input`. Forms must still post the same field names (`category_id` etc.; bits-ui renders a hidden input). The merge-dialog select keeps its state binding.

**M2, other hand-rolled controls.**
- Radio chips (same `chip`/`has-checked` classes) at `src/lib/components/plan/cook-choice.svelte:20-27`, `assign-sheet.svelte:134-144` (slot), `meal-fields.svelte:264-276` (effort) → `RadioGroup` or single-select `ToggleGroup`, styled as chips, still posting the same form values.
- Visible native radios `src/routes/settings/data/+page.svelte:148-160` → same component as above.
- Toggle chips (`aria-pressed` buttons, copied class strings) at `assign-sheet.svelte:74,108-115`, `tag-picker.svelte:94,168-176`, `src/routes/search/+page.svelte:98,168-203`, `src/routes/surprise/+page.svelte:99,192-228`, `src/lib/components/search/tag-chip.svelte:21-26` → `Toggle`/`ToggleGroup` or one shared `Chip` built on it. Keep `tag-chip`'s three-state behaviour but expose state via `aria-pressed` where possible (L5).
- `<details>/<summary>` `meal-fields.svelte:183-189` → `Collapsible`.
- Status pills: `plan/day-card.svelte:67-72` ("Heute"), `src/routes/meals/[id]/+page.svelte:114-132,177-182`, `src/routes/requests/+page.svelte:73-77`, `settings/data/+page.svelte:206-209`, `tags/+page.svelte` → `Badge`.
- Inline alerts: `src/routes/login/+page.svelte:66`, `src/routes/meals/new/+page.svelte:62,68`, `src/routes/meals/[id]/edit/+page.svelte:45`, `tags/+page.svelte:67`, `settings/data/+page.svelte:168,171,193` → `Alert` (destructive variant for errors).
- Anchor styled as button `src/lib/components/plan/rediscover-strip.svelte:41-52` → `<Button href>`.
- The native file input is out of scope here (handled in the i18n issue).

Theme via CSS variables in `src/routes/layout.css`; no per-file colour literals. Mobile-first at 375px, all controls at least 44px tall. German labels/aria-labels from `de.ts`, informal "du". No emojis; any icons (e.g. select chevron, check) are lucide.

## Open questions
