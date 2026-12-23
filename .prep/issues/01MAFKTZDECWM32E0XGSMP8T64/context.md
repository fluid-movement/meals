Implementer: **sonnet**. Two components, layout only.

Read first: the last row of section 6 and step 8 of section 8 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`; findings F1 and F6 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D4.md`. Today's look: `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D4/full-plan.png`.

**Files:** `src/lib/components/plan/day-card.svelte`, `src/lib/components/plan/meal-picker-sheet.svelte`, `src/lib/plan-view.ts` only if needed.

- **Day card:** the two add buttons fit on one line at 375px (today they need 312px and have 307px, so they wrap). "Frühstück & Snack" becomes an icon button with a label for screen readers, icon from `src/lib/components/app/icons.ts`. Less vertical space. This look is a default, not confirmed by the user.
- **Picker:** "Wünsche" and "Wiederentdecken" are hidden while the search field has text.

**Must survive:** the desktop week grid, quick-create for a name without a match, the order of items in a slot, tap targets of 44px on touch, today's card standing out.
