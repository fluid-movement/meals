---
title: Creating and adding tags is easier, in the meal form and on the tags page
kind: code
tags:
  - ui
---

Creating and adding tags is easier, both in the meal form and on the tags page.

The user asked only for this issue; how it should work is still to be settled with them before it is defined.

What the app does today (2026-12-23), as a starting point:

- Meal form (`src/lib/components/meals/tag-picker.svelte`): existing tags are in a closed list, and new ones are typed into a separate field with a category select and a "Hinzufügen" button. While typing, existing tags are not offered.
- Tags page (`src/routes/tags/+page.svelte`): a tag cannot be created there. The empty state sends the user to a meal. Categories can be created there, at the bottom of the page.
- Categories cannot be created in the meal form (decision 01MAC4TP4EW8RRXHE802BZHZDP).

To settle with the user: what bothers them most today, whether one field should both find and create tags, and whether a category is asked for when a tag is created or set later.

## Open questions
