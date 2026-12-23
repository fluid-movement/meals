Implementer: **sonnet**. Clear rules and existing patterns; the actions already have their shape from the issue before.

Read first: N7 in section 3 and point 2 of 4.1 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`; finding F1 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D1.md`.

**1. One reader.** New `src/lib/server/form.ts` with `formText(form, name)`: a string, NUL removed, "" when missing; and the readers for repeated fields. It replaces the copies in `src/lib/server/plan-actions.ts`, `src/lib/server/requests-actions.ts`, `src/lib/server/meal-form.ts`, `src/routes/tags/+page.server.ts` and the direct `form.get` calls in `src/lib/server/like-action.ts` and `src/routes/meals/+page.server.ts`. The login page keeps its own reading.

**2. One place for limits.** `src/lib/meal-schema.ts` holds all of them: next to `MEAL_LIMITS` one rule for names of tags and categories (100, today's limit of the import) and one for the note of a wish (500, as today). Notes of planned items have no limit today; they use the one for meal notes, `MEAL_LIMITS.notes` (20,000). `src/lib/import-export/schema.ts` takes the name limit from there.

**3. Checked where data enters:** in the actions, before the data function, also for new tags typed in the meal form (`readPickedTags`) and for quick-create in the planner. Data functions do not check. `requests.ts` no longer cuts notes. A name field answers through `errors`, a note through `error`; German texts in `src/lib/i18n/de.ts`. Inputs get the matching `maxlength`.

**Undo** sends back what was stored, so restoring a planned item or a wish must accept an over-long old note.

**Accepted:** a tag stored with an over-long name asks for a shorter one when it is saved, also when only its category changed.

**Not here:** the backup's own limits (import issue). `static/meal-inspo.schema.json` must not change.

**AGENTS.md:** limits for typed text live in `meal-schema.ts` and are checked in the action; read form fields with `formText`.
