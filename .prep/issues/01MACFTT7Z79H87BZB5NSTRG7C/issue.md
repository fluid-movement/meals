---
title: 'Design system 2a: shadcn form controls (Select, Combobox, RadioGroup, Toggle, Collapsible, field token)'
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

Design system, part 2a (form controls): replace every native select and the hand-rolled radio/toggle chips and `<details>` with shadcn-svelte components, and give all text fields and the new controls one shared field height and radius. The touch-size sweep for buttons, Badge, Alert and Button href are the follow-up issue (DS2b, which depends on this one).

**1. Add the components with the shadcn-svelte CLI.** Installed today: button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea. Add select, radio-group, toggle, toggle-group, collapsible, popover and command (Popover + Command make the Combobox) after 01MACF6J8EADEYJ3HZ7A5257SG has switched `components.json` to `iconLibrary: "lucide"`. Run `add` once without `-y`/`--overwrite`; existing files under `ui/` (button.svelte with translated strings and the DS1 hover token, dialog, sheet, input) must not be overwritten, and the CLI must not change the `tailwind-variants` version (it downgraded it once, finding 01MAC391AGCW72YEV1156Q65KW). Translate any generated English sr-only/aria strings (e.g. "Close", "Toggle") into `de.ts`, as was done for dialog (decision 01MAC48VKZ89P2BC77SAG0Q2HE).

**2. No native selects anywhere (user decision).** The user dislikes native selects: do not use `<select>` or a NativeSelect wrapper anywhere, not even on phones. Short lists use the shadcn `Select`; long lists use a shadcn-style searchable `Combobox` (Popover + Command, German placeholder and empty text from `de.ts`), built once as a reusable component.
- `meals/tag-picker.svelte` new-tag category → `Select`.
- `routes/tags/+page.svelte`: rename tag category → `Select`; merge category into … → `Select`; merge dialog survivor tag (lists every tag, can be 100+; has no `name`, binds local state) → `Combobox`; drop the hand-rolled `select` class const.
- Select rules: `type="single"`; `name` only where the value is posted (bits-ui renders a hidden input then); forms post the same field names as today (`category_id`, `target_id` etc.). shadcn-svelte's Select has no `Select.Value`: derive the trigger label from the options list, and use a `"none"` sentinel item for "Keine Kategorie" mapped to empty/null on the server, so the trigger never shows a blank or a raw id. Every posted Select starts with a valid value (merge target = first other category); because browser `required` does not work on hidden inputs, the submit button is disabled while the value is empty. Dialog Selects follow the seed-on-open pattern from 01MACG9DCNRTREJD2JHVMMDQVF, so opening rename for another tag shows that tag's category and a just-merged (deleted) category id is never kept.
- Select/Combobox content: keep the wrapper's `z-50` and the portal (never `portalProps={{disabled:true}}` inside the scrolling sheet, which clips it); `max-h-[min(20rem,var(--bits-select-content-available-height))]` with scroll; the Dialog stays open after a pick and the body scrolls again after the Dialog closes.

**3. Posted chip values → `RadioGroup` (M2).** `plan/cook-choice.svelte` (cook; "Niemand" posts `cook_user_id=`), `plan/assign-sheet.svelte` (slot), `meals/meal-fields.svelte` (effort; keep `EffortIndicator` from the icon issue for display) and the visible native radios for the import mode on `routes/settings/data/+page.svelte`. Values that are posted always use RadioGroup with `name` on the root (it posts a hidden input and cannot be deselected). Style `RadioGroup.Item` as the chip (`data-[state=checked]:border-primary` etc.) and drop the dot indicator. Each root has `aria-labelledby` pointing at its visible legend. Import mode: `onValueChange={(v) => { mode = v; onMode(); }}` with no separate `bind:value`, so the dry run re-runs with the new mode.

**4. Client-state chips → `Toggle`/`ToggleGroup` (never form values).** bits-ui ToggleGroup has no `name` and no hidden input, and single mode sets the value to `""` when the active item is tapped again. So ToggleGroup/Toggle are used only for client state, and every single-select ToggleGroup ignores `""` in `onValueChange` (tapping the selected chip again keeps it selected).
- `routes/search/+page.svelte` and `routes/surprise/+page.svelte` effort filter: single ToggleGroup with string values `"any"|"1"|"2"|"3"` mapped to `data.filters`; the liked filter is a `Toggle` with `pressed`.
- `assign-sheet.svelte` date chips: single ToggleGroup bound through a getter/setter that ignores `""`, keeping the date Input in sync (today deselecting empties the date Input and disables submit).
- `tag-picker.svelte`: one `Toggle` per tag (not a ToggleGroup, so chips keep normal Tab order and `aria-pressed`), the hidden `tag` inputs stay the source of FormData.
- `search/tag-chip.svelte` stays a custom three-state component (include/exclude/off); only restyle it on the shared chip styles, keep its state semantics.
- Any ToggleGroup root has an accessible name (`aria-labelledby` on the visible label).

**5. `<details>/<summary>` → `Collapsible`** in `meal-fields.svelte`: `Collapsible.Root bind:open`, Content without `{#if}` (collapsed fields must stay in the DOM and still post, otherwise saving the edit page would clear urls/book/effort/minutes); chevron is lucide `ChevronDown`, rotated via `data-[state=open]`.

**6. One field height and radius.** Add `--field-height` (2.75rem, 44px) and `--radius-field` to `src/routes/layout.css` and use them in Input, Textarea (radius), the Select trigger and the Combobox trigger; drop the per-call `h-12 text-base` on inputs. Pill-shaped as today, per the cards-only radius decision. The new controls are at least 44px tall on touch layouts (the maia registry builds Select trigger `h-9`, SelectItem rows ~32px, toggles `h-9`): Select/Combobox items, radio chips, toggles and the Collapsible trigger get at least 44px; a smaller size on desktop is allowed only via `pointer-fine:` (never `lg:`).

Theme via CSS variables in `layout.css`; no per-file colour literals; follow `.agents/skills/shadcn-svelte/rules/styling.md` and `rules/forms.md`. Mobile-first at 375px. German labels/aria-labels from `de.ts`, informal "du". No emojis; icons (select chevron, check) are lucide. No visible text changes beyond the new placeholder/empty strings.

## Open questions
