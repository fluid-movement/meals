---
name: meal-import
description: Turn a list of meals (pasted text, a cookbook index, recipe links) into a valid meal-inspo import JSON file. Use when the user wants to bulk-add meals to meal-inspo or asks for an import file.
---

# Meal import file

Produce one JSON file in the meal-inspo "meals" format (version 1) that the user can import in the app.

## Files

- `schema.json` – JSON Schema (draft 2020-12) of the import file. A copy of `static/meal-inspo.schema.json`; `pnpm schema:generate` keeps both in sync. Do not edit it by hand.
- `examples/*.json` – three valid files: `text-list.json` (plain list), `cookbook-index.json` (book and page), `links.json` (recipe URLs).

## Format

```json
{ "format": "meal-inspo", "version": 1, "meals": [{ "name": "…" }] }
```

- Agent format only: no `id`, no `tag_ids`, no `kind: "backup"`. `kind` may be left out (or `"meals"`).
- Only `name` is required per meal. Optional: `urls` (http/https), `book_title`, `book_page` (string), `notes` (plain text or markdown, see below), `effort` (1 easy – 3 elaborate), `tags`, `external_id`.
- `book_title` names a cookbook of the app, whatever the case, spaces or umlauts; one that does not exist yet is created. Use one spelling per book.
- `notes` may hold a recipe as markdown with headings (`##`, `###`), bullet and numbered lists, `**bold**`, `*italic*` and `[text](https://…)` links. Tables, HTML, code and quotes arrive as plain text, images as their description only; a task list makes the whole text unformatted. Max 20,000 characters.
- Never invent data. Leave out fields you do not know (no guessed URLs or pages). Max 2000 meals per file.
- `external_id`: a stable id from the source (e.g. `buchkürzel-seite`, or the recipe URL) if there is one; a meal is the same as a stored one if this id matches, else if the name matches, so re-importing does not create duplicates. A row that only shares a link with a stored meal is not imported; the preview lists it.

## Tags and categories

- Names are German, singular where natural, capitalized: `Nudeln`, `Suppe`, `Vegetarisch`, `Schnell`, `Ofen`.
- A tag is either a plain string (`"Suppe"`) or `{ "name": "Italienisch", "category": "Küche" }`. Give a category only to group tags, e.g. `Küche` for cuisines; plain tags need none.
- Reuse existing tag names. Ask the user for their current tags (Mehr > Daten > Exportieren > Gerichte-Liste lists them per meal) and use exactly those spellings. Tags are matched by name and alias, so do not create near-duplicates (`Pasta` vs `Nudeln`, `Vegetarisch` vs `Vegi`). Only add a new tag when nothing existing fits.
- Keep it to 1-4 tags per meal.

## Steps

1. Read the user's input (text, cookbook index, links). Ask for the existing tag names if not given.
2. Write the file, using the closest example as a template. Meal names in German as given by the source.
3. Validate against `schema.json`, e.g. with ajv-cli (draft 2020-12):

   ```sh
   npx --yes -p ajv-cli@5 -p ajv-formats@2 ajv validate --spec=draft2020 -c ajv-formats --strict=false \
     -s skills/meal-import/schema.json -d meals.json
   ```

   Fix every reported error and re-run until it says `valid`. (Inside the repo, `src/lib/import-export/schema.ts` exports the zod `importFileSchema`, which is the source of truth.)

4. Tell the user to import the file in the app via **Mehr > Daten > Importieren**: pick the file, check the preview (dry run, nothing is saved yet), and only then confirm with "Jetzt importieren".
