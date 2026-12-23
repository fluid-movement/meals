Implementer: **sonnet**. Many files, but every change is mechanical. This issue runs alone: it touches nearly every page.

Read first: section 6 and step 1 of section 8 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

**1. Lint.** In `eslint.config.js` switch the type-aware rules off for `**/*.svelte`, `**/*.svelte.ts`, `**/*.svelte.js` (typescript-eslint's `disableTypeChecked`). Plain `.ts` files keep them.

**2. Unused files.** Delete these 34 files under `src/lib/components/ui/` and their exports in each folder's `index.ts`; confirm with `pnpm check` and `pnpm build`:
- alert: alert-action; card: card-action, card-footer; dialog: dialog-close, dialog-footer; sheet: sheet-close, sheet-footer, sheet-trigger
- command: command-dialog, command-group, command-link-item, command-loading, command-separator, command-shortcut
- dropdown-menu: -checkbox-group, -checkbox-item, -label, -shortcut, -sub, -sub-content, -sub-trigger
- input-group: input-group-button, input-group-text, input-group-textarea
- popover: popover-close, popover-description, popover-header, popover-title
- select: select-group, select-group-heading, select-label, select-separator, select-value
- the whole folder `separator`

Also delete `src/lib/index.ts` with the import alias `"#lib"` in `package.json` (`"#lib/*"` stays), and the scripts `db:push` and `db:migrate` (they bypass the locked migration at startup). The Combobox and what it uses stay for now.

**3. Defaults.** `size="touch"` with `class="press"` is on nearly every `Button`: make both the default in `src/lib/components/ui/button/button.svelte` and delete the overrides. Do the same for `font-display` on the sheet, dialog and card titles. 44px applies to touch; icon buttons may stay 36px with a mouse (default, not confirmed by the user). This changes 01MAECDFPRW95ZC2A02K5JKWWC in part: touch size and `press` were set at each call site.

**4. Bottom sheet.** In `src/lib/components/ui/sheet/sheet-content.svelte` remove `data-[side=bottom]:h-auto`: it beats the picker's `h-[85dvh]`, so the sheet grows to 4000px. Move the classes that all three bottom sheets repeat into this file (`mx-auto w-full max-w-lg rounded-t-3xl pb-[env(safe-area-inset-bottom)]`). The three sheets: `src/lib/components/plan/meal-picker-sheet.svelte`, `src/lib/components/plan/item-sheet.svelte`, `src/lib/components/assign-sheet.svelte`. No `BottomSheet` component.

**5. Small defects.** Toasts sit above the tab bar on the phone (`src/routes/+layout.svelte`, safe area included). The heart's label contains the meal's name (`src/lib/components/meals/like-button.svelte`); state stays in `aria-pressed`. A singular for servings in `src/lib/i18n/de.ts`.

**6. `t()`** in `src/lib/i18n/de.ts` accepts only paths that lead to a string in `de`.

**Must survive:** the look of every page in light and dark, menus that give the focus back, the initial focus of the picker on touch, tap targets of 44px on touch.

**AGENTS.md:** one line: touch size and press are the button's default; do not repeat them.
