---
title: 'Icons: switch to lucide and remove all emojis from the UI'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACG9D04V2JTPGGG3CYZBDMA
---

Switch the app's icon set from Hugeicons to lucide and remove all emojis from the UI. Playful stays (palette, rounded shapes, friendly German microcopy) but emojis do not: user decision, they look bad. This issue is the icon foundation for the rest of the queue: `components.json` must point at lucide before any later issue runs `shadcn-svelte add`, and glyph-touching issues build on the icons chosen here.

Icon library (requirement, not optional)
- Install `@lucide/svelte`. Set `components.json` `"iconLibrary": "lucide"`.
- Port every Hugeicons import to lucide. Today 10 files import Hugeicons: `src/lib/components/ui/sheet/sheet-content.svelte`, `ui/dialog/dialog-content.svelte`, `ui/dropdown-menu/dropdown-menu-sub-trigger.svelte`, `dropdown-menu-checkbox-item.svelte`, `dropdown-menu-radio-item.svelte`, `ui/sonner/sonner.svelte`, `src/lib/components/meals/like-button.svelte`, `src/routes/+layout.svelte`, `src/lib/components/app/nav-items.ts`, `src/lib/components/app/more-menu.svelte` (re-check with `rg -il hugeicons src`).
- Remove `@hugeicons/core-free-icons` and `@hugeicons/svelte` from package.json (and the lockfile).
- Icon rules: same icon for the same concept everywhere, one size scale, colour via `currentColor`/theme variables, `aria-hidden="true"` when decorative; icon-only buttons keep a German `aria-label`.

Emoji removal
- Remove emojis from every user-visible string: src/lib/i18n/de.ts, components, routes, empty states, buttons (e.g. slot labels like "+ 🥗 Mittagessen" on /plan), toasts, headings, nav ("☀️ Heute"), suggestions ("Surprise us"), PWA manifest name/description, page titles, meta tags, share text, the offline fallback page and `src/lib/sw/offline.ts` (has an `emoji` field: remove it or turn it into an icon name), the skills/meal-import example files and any seed/e2e text that renders emojis. No doubled spaces or dangling separators where an emoji was removed.
- Where an emoji carried meaning (slot types breakfast/lunch/dinner/snack, nav items, empty states, suggestions, dashboard tiles, status badges, export cards on /settings/data), replace it with a fitting lucide icon; where it was purely decorative, drop it without a substitute.
- Emoji or text glyphs used as functional icons become lucide icons: tags row actions edit/merge/delete (`src/routes/tags/+page.svelte`), wish remove (`src/routes/requests/+page.svelte`), assign/plan on /search, request button (`meals/request-button.svelte`), ♻️ on /meals, "✅ Jetzt importieren" on /settings/data; text glyphs `＋`, `▲`/`▼`, `–`, `✕`, `▾`, `←`/`→`, `⇅`/`⧉`, "← Zurück" in `plan/day-card.svelte`, `routes/plan/+page.svelte`, `meals/meal-fields.svelte`, `meals/tag-picker.svelte`, the tags merge dialog and `routes/meals/[id]/+page.svelte`. `EmptyState` (`src/lib/components/app/empty-state.svelte`) takes a lucide icon component instead of an emoji; the meal list placeholder thumbnail (🍽️) gets a lucide icon.
- Effort display: this issue is its single owner. Add one shared `EffortIndicator` component (e.g. `src/lib/components/meals/effort-indicator.svelte`) rendering the lucide `Flame` icon n times (aria-hidden) with an accessible German label from de.ts such as "Aufwand 2 von 3"; replace every `'🔥'.repeat(n)` (meal detail, meal list items, search, surprise, wherever `rg "🔥|repeat\(" src` finds it) with it.
- `day-card.svelte` add-slot chips: drop the `aria-label` that duplicates the visible text once the glyph is an aria-hidden icon.
- User-entered data (meal names, notes, tags, imports) may contain emojis and is left alone; nothing strips emojis from stored or imported data.
- Guard test (Vitest `server` project): scans `src` (excluding `*.spec.ts` and user-data fixtures) for `\p{Extended_Pictographic}`, U+FE0F and U+200D and fails with file:line. Update any tests/e2e that asserted emoji text.
- AGENTS.md Design section: replace "food emoji or illustrations are welcome" with "no emojis in the UI; icons are lucide; illustrations are fine".

## Open questions
