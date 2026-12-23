Implementer: **opus** (an editor inside a form with several ways to refill it). Keep it small: no feature beyond the requirement.

**Meal page** (`src/routes/meals/[id]/+page.svelte`, the card with `meal.notes`): `marked`'s lexer (`breaks: true`) gives tokens, one small component draws them with ordinary elements. Links go through the existing check for http(s) addresses and open like the source links. Headings start below the page title in the outline. It renders on the server, so saved pages work offline without extra work.

**Field** (`src/lib/components/meals/meal-fields.svelte`, `notesControl`): Tiptap with StarterKit cut down to the supported formats, `@tiptap/markdown`, and a toolbar of our own Toggle or Button components with lucide icons: heading, sub-heading, bold, italic, bullet list, numbered list, link. A hidden input `notes` carries the text: the original until the user changes something in the editor, the editor's markdown afterwards. Load the editor lazily; until it is there the textarea is there. It looks like our other fields (tokens in `layout.css`).

**One rule for special cases:** see the decision on supported formats. Page and field use the same function.

**Measured in a trial** (`/Users/andre/coding/web/meal-inspo/.prep/local/design/recipe-notes/findings.md`): the 38 recipes survive the editor; `~`, `_` and `[` come back escaped (fine, the page reads them back); `&` comes back as `&amp;`, which must not reach the page or the search; a table comes back empty.

**Must survive:** `src/lib/meal-draft.ts` reads `notes` from the FormData; both meal forms rebuild the fields with `{#key}`; `focusInvalid` must reach the field when `notes` is refused; "Mehr Details" opens when notes have a value; the label belongs to the field; the limit `MEAL_LIMITS.notes` is checked by the server (a contenteditable has no `maxlength`); a new build must not throw typed text away (`hasInput` in `src/lib/sw/client.svelte.ts`: does it see text in the editor?). CSP in `vite.config.ts` stays as it is.

The import file `/Users/andre/Downloads/rezepte-meal-inspo.json` is personal and the repository is public: use it only for manual tries, never copy it into the repo. Test texts are invented.

Update README (meals line, stack) and `skills/meal-import/SKILL.md` (notes may hold markdown), and one AGENTS.md line if a rule binds later code.
