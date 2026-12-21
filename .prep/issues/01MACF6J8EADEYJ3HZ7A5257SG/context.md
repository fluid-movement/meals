src/lib/i18n/de.ts, src/routes/**, src/lib/components/**, static/manifest.webmanifest, src/app.html, offline fallback page in the service worker, skills/meal-import examples, e2e/ and *.spec.ts expectations, AGENTS.md Design section. Find emojis with a regex over \p{Extended_Pictographic} plus U+FE0F and U+200D. Icons: lucide only (check package.json / src/lib/components/ui for what is installed; do not add another icon library such as Hugeicons). Keep German text in de.ts without the emoji; icons live in the markup.

## Additional findings from the UI audit to cover in this change

Merge notes for the existing emoji-removal issue (audit finding M9, follow-up #10)

No separate draft: the audit's "replace emoji/text-glyph icons" suggestion overlaps the existing emoji-removal issue. The correct icon set is **lucide** (the audit suggested Hugeicons; ignore that). Note that `@hugeicons/core-free-icons` and `@hugeicons/svelte` are currently dependencies and Hugeicons are used in `src/lib/components/app/nav-items.ts`, `ui/sonner/sonner.svelte` and `app/more-menu.svelte`; for one consistent icon language those should move to lucide too and the Hugeicons packages be removed (check that the emoji issue covers this).

Extra findings the emoji issue implementer should also cover (from the audit, line numbers as of commit 302ad7b):

Emoji used as functional icons
- `src/routes/tags/+page.svelte:120,135,144,168,177` — row actions ✏️ 🔀 🗑️ (edit, merge, delete).
- `src/routes/requests/+page.svelte:109` — 🗑️ remove wish.
- `src/routes/search/+page.svelte:247` — 📅 assign/plan.
- `src/lib/components/meals/request-button.svelte:57` — 🙏 request.
- `src/routes/meals/+page.svelte:101` — ♻️.
- `src/routes/settings/data/+page.svelte:115` — 🍝 / 🗄️ on export cards; "✅ Jetzt importieren" at `:229-231`.
- `{'🔥'.repeat(n)}` effort display in several places (e.g. `src/routes/meals/[id]/+page.svelte`, meal list items) — replace with repeated lucide `Flame` or text; the i18n draft (11) moves the formatter into `format.ts`.
- `src/lib/components/app/empty-state.svelte` and the meal list placeholder thumbnail (🍽️, L6) — empty states and placeholders need a lucide icon or illustration instead.
- Nav label "☀️ Heute" (L6, `/plan` page header / nav).

Text glyphs used as icons (inconsistent baselines, should be lucide)
- `src/lib/components/plan/day-card.svelte:88,128,138,166` — `＋`, `▲`/`▼` reorder, `–` empty-slot marker, add-slot chip.
- `src/routes/plan/+page.svelte:46,59` — `←`/`→` week navigation.
- `src/lib/components/meals/meal-fields.svelte:188,221,233` — `▾` details toggle, `✕` remove URL, `＋` add URL.
- `src/lib/components/meals/tag-picker.svelte:117,138,150,222` — `＋`, `✕`, `▾`.
- `src/routes/tags/+page.svelte:283` — `⇅`/`⧉` in the merge dialog.
- `src/routes/meals/[id]/+page.svelte:62-70` — "← Zurück" back link.

Accessibility details
- `day-card.svelte:149-157`: add-slot chips set an `aria-label` that duplicates the visible text; drop it once the emoji/glyph is replaced by an `aria-hidden` lucide icon.
- Icon-only buttons must keep their German `aria-label`; lucide icons get `aria-hidden="true"` and inherit `currentColor`.

Overlap with drafts
- 01 moves the reorder controls out of the day card; 06 enlarges add/reorder/close buttons; 02 needs a lucide icon in `EmptyState` for the error page. Whichever lands first should not reintroduce glyphs.
