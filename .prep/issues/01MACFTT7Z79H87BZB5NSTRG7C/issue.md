---
title: 'Design system 2: shadcn controls and touch-size defaults'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACF6J8EADEYJ3HZ7A5257SG
  - 01MACG9DCNRTREJD2JHVMMDQVF
  - 01MACF3WDS2QAQSMDATJ6AGNB7
tags:
  - ui
---

Design system, part 2 (controls): replace native selects and hand-rolled controls with shadcn-svelte components, and give buttons, inputs and close buttons touch-size defaults so callers stop overriding them.

**1. Add the missing components with the shadcn-svelte CLI.** Installed today: button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea. Add select, radio-group, toggle, toggle-group, badge, alert, collapsible (`components.json` already points at lucide after 01MACF6J8EADEYJ3HZ7A5257SG). `.agents/skills/shadcn-svelte/rules/forms.md` says dropdowns use `Select`.

**2. Native `<select>` → `Select` (M1).** `meals/tag-picker.svelte` (new-tag category), `routes/tags/+page.svelte` (rename tag category; merge dialog survivor tag, which has no `name` and binds local state; merge category into …) and the hand-rolled `select` class const in tags. Styled like `Input`. Forms still post the same field names (`category_id` etc.; bits-ui renders a hidden input); the merge-dialog select keeps its state binding.

**3. Radio chips → `RadioGroup` or single-select `ToggleGroup` (M2).** `plan/cook-choice.svelte`, `plan/assign-sheet.svelte` (slot), `meals/meal-fields.svelte` (effort; keep `EffortIndicator` from the icon issue for display) and the visible native radios for the import mode on `routes/settings/data/+page.svelte`; styled as chips, posting the same form values.

**4. Toggle chips.** `aria-pressed` buttons with copied class strings in `assign-sheet.svelte`, `tag-picker.svelte`, `routes/search/+page.svelte`, `routes/surprise/+page.svelte` → `Toggle`/`ToggleGroup` or one shared `Chip` built on `Toggle`. `search/tag-chip.svelte` stays a custom three-state component (include/exclude/off; `Toggle` is two-state); it is only restyled on the shared chip styles and keeps its current state semantics.

**5. Other replacements.** `<details>/<summary>` in `meal-fields.svelte` → `Collapsible`. Status pills ("Heute" in `day-card.svelte`, `meals/[id]/+page.svelte`, `requests/+page.svelte`, `settings/data/+page.svelte`, tags) → `Badge`. Inline alerts in `login/+page.svelte`, `meals/new/+page.svelte`, `meals/[id]/edit/+page.svelte`, `settings/data/+page.svelte` → `Alert` (destructive for errors); the tags page banner is already gone (removed by 01MACG9DCNRTREJD2JHVMMDQVF), do not reintroduce it. Anchor styled as button in `plan/rediscover-strip.svelte` → `<Button href>`. The native file input is out of scope (German tidy-up issue).

**6. Touch-size defaults (M4, M5; measured at 375px).** Button default `h-9` and `icon` `size-9` (`ui/button/button.svelte`), Input `h-9` (`ui/input/input.svelte`); the string `press h-12 rounded-full px-6 text-base` (or similar) is repeated ~60 times. Sheet and Dialog close buttons are `icon-sm` 32x32 (`ui/sheet/sheet-content.svelte`, `ui/dialog/dialog-content.svelte`); `day-card.svelte` `iconBtn` is 40x40 (`lg:size-8` on desktop) and the day-name link ~28px tall; the desktop logo link in `+layout.svelte` is 32px tall. Expected: touch variants in the shadcn Button (e.g. `size="touch"`/`"icon-touch"`) or 44px defaults, Input 44px by default; the repeated overrides replaced by the variant; icon buttons `size-11` on touch layouts (`lg:size-9` acceptable with a pointer); `min-h-11` on the day link; 44px close buttons. One shared field radius for Input, Textarea and Select via a theme variable in `layout.css` (pill-shaped as today, per the cards-only radius decision).

Theme via CSS variables in `layout.css`; no per-file colour literals; follow `.agents/skills/shadcn-svelte/rules/styling.md` for variants. Mobile-first at 375px, all controls at least 44px tall. German labels/aria-labels from `de.ts`, informal "du". No emojis; any icons (select chevron, check) are lucide. No visible text changes.

## Open questions
