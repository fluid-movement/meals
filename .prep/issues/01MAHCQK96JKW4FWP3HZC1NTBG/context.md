The server and the posted `tag` JSON of the meal form stay as they are (`readPickedTags`, `applyPickedTags`, `keepMealDraft`): new tags are already created only in `saveMeal`.

**Picker** (`src/lib/components/meals/tag-picker.svelte`)

- No Collapsible, no list of chosen tags. The cloud is always open and complete, built with `groupTags` and `Toggle` with the shared `chip`. If "Ohne Kategorie" is the only group, its heading is left out.
- State: `picked` as today, plus `created` (new tags, seeded from `selected` without an id). The cloud holds `tags`, `created`, and picked tags whose id is no longer in `tags` (the partner deleted or merged them; the server already handles that on save). Within a group the order is by `normalizeName`, new ones included. Hidden `tag` fields only for what is picked.
- The cloud does not filter while typing, since the field below would jump. Under the field: at most 6 existing or new tags whose folded name or alias contains the text, as chips; a tap selects, clears the field and keeps the focus in it. `data.tags` already has `aliases`; pass them in. Do not offer anything for an empty field.
- Without an exact match (name or alias, folded, in `tags` and `created`): "Anlegen in:" with a chip per category and "Ohne Kategorie"; without categories one button "Anlegen". This replaces the category Select and "Hinzufügen". An exact match offers no creation.
- Enter and submit: an exact match (also by alias) is selected, else the tag is created without a category. The `formdata` listener stays as the place for this.
- Suggestions from a link stay in their dashed box above the cloud. One is offered only while it is neither in `picked` nor in `created`, so one that was accepted and tapped off does not show twice.
- No tags yet: only the field, with a short hint. `errors.tags` stays under the field. A refused save and the draft bring the selected new tags back; unselected new ones may be lost.
- Announce nothing extra; `aria-pressed` of the Toggle says what is selected. The groups are labelled by their headings.

**Tags page** (`src/routes/tags/+page.svelte`): `groupTags`, one heading per category; the category name goes from the rows. Name and counts form the link to `/meals?inc=<id>`, at least 44px high, with a chevron from `icons.ts`. A tag without any meal is plain text. `listTags` (`src/lib/server/tags.ts`) gets `archived_count`; the text is like "3 Gerichte · 1 im Archiv", and with only archived meals the link adds `archived=1`. Build the address with `serializeSearchFilters`. The dialogs for delete and merge keep the total. Rows stay `li` with the name as it is (`e2e/sw-freshness.e2e.ts` relies on it). Categories stay as a section at the bottom.

**Library** (`src/routes/meals/+page.svelte`): under the filter row a chip per tag in `inc` and `exc`, with a cross, excluded ones recognisable as such without colour alone; a tap removes that tag from the filter through `urlFilters`' `change`. Not `TagChip`, whose tap would go on to "exclude". Nothing is shown without tag filters.

Remove strings, icons and imports that are no longer used. `de.ts` for all texts, informal "du". README if it describes the picker.

**Tests:** `tag-picker.svelte.spec.ts`, `tags.spec.ts`, `tags-page.svelte.spec.ts`; no new e2e file. Existing e2e that use the picker are adapted.
