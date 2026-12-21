---
title: 'Meals: create, edit, archive, list'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
  - 01MABZ23TXRT6AT5VKRKQ3HMBK
  - 01MABZWYW3V3STX5AE26DM95KB
priority: high
---

Mobile-first meal CRUD, scoped to the user's household. A meal has a name (the only required field), zero or more URLs, optional book title + page number, notes, effort (1-3), prep/cook minutes, servings, image (an external https URL only) and tags (tags issue). Creating a meal must be quick: name alone is enough and saves in one step; the other fields are optional and can be filled later. The new-meal form accepts ?url= and ?name= prefill (used by the share target and the planner's quick-create).

Duplicates: on create, if a meal with the same normalized name exists in the household (archived or not), show a German warning linking to it (and offering to un-archive an archived one) with "trotzdem speichern"; duplicates are allowed.

URLs: URL fields accept only http and https. Put the meal input validation in one shared zod schema (src/lib/meal-schema.ts) reused by the import issue. Store url_normalized (lowercase host, strip www., drop utm_* and other tracking params, drop trailing slash) and name_normalized (lowercase, trim, collapse whitespace, German folding ä->a, ö->o, ü->u, ß->ss, then strip remaining diacritics) via shared pure functions in src/lib/normalize.ts that tags and import reuse.

Archive rules: archiving sets archived_at. Archived meals disappear from the meal list, search, suggestions and every meal picker; they stay visible in history and on planned items that already reference them; open requests for the meal are deleted in the same transaction; un-archive (restore) is possible from the meal detail page and from an "Archiv" view of the list (?archived=1). Meals are never hard-deleted.

Pages: meal list with a simple name filter, meal detail, new, edit. Every id referenced in a write (meal id, later tag ids) is verified to belong to the caller's household; householdId always comes from locals, never from client input.

## Open questions
