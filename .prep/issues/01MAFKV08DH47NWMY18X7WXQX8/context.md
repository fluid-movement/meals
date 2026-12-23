Implementer: **sonnet**. Clear changes in few files; the last part is a walk through the app.

Read first: row RC5 of section 5 and step 10 of section 8 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

**1. Select instead of Combobox** (default, not confirmed by the user) for the target of a tag merge in `src/routes/tags/+page.svelte`. bits-ui's Select jumps by typing. Then `src/lib/components/app/combobox.svelte`, the folders `command`, `popover` and `input-group` under `src/lib/components/ui/` and `de.combobox` go. If the user says no: skip this part, all of it stays.

**2. Dialogs of the tags page:** each form is created when its dialog opens, with a snapshot of its entity. `lastOpen`, `live`, `view` and the suppressed Svelte warning go. The page stays one file; no shared confirm dialog.

**3. Meal form:** in `src/lib/components/meals/meal-fields.svelte` the repeated block of label, input, hint and error becomes a snippet in the same file. After a refused save the first `[aria-invalid]` field gets the focus and is visible (`src/routes/meals/new/+page.svelte`, `src/routes/meals/[id]/edit/+page.svelte`). In `src/lib/components/meals/tag-picker.svelte` the tags that are not chosen are closed until opened.

**4. At the end:** check `README.md` against the code (features, service worker, layout). Walk once through the whole app as a user at 375px and on desktop, and report what does not fit. Do not fix larger finds here.

**Must survive:** the meal draft across the login and the duplicate hint with typed input (`src/lib/meal-draft.ts`); a typed but not yet added tag is kept; no native select.

**Standing decision 01MAD1GHDGC4PF9KC157PPVNKD** (no native selects; ToggleGroup never carries form values) stays; only its mention of the Combobox is outdated.
