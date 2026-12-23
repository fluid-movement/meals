---
title: 'Tags: choose from a visible cloud in the meal form, and open a tag''s meals from the tags page'
kind: code
tags:
  - ui
priority: high
---

Choosing tags is quick, because the existing ones are in view, and the tags page leads to the meals.

Meal form (new and edit):

- All existing tags are visible at once as a cloud, grouped by category. A tap selects or deselects. Selected tags are highlighted in the cloud; there is no second list of them.
- Below the cloud is one field for a new tag. While typing, existing tags that match are offered directly under it; a tap selects the tag.
- If no tag has that name, one tap creates it, in a category or without one. The new tag joins the cloud in its group, selected.
- A new tag is stored only when the meal is saved with the tag selected. Tapped off, it stays in the cloud until the form is left, and is not stored.
- Text left in the field when saving still counts as a tag, as today.
- Tags suggested by a pasted link are still only offered; an accepted one is selected in the cloud.

Tags page:

- Tags are listed by category, with those without a category last.
- Tapping a tag opens the library filtered by it. Edit, merge and delete stay separate buttons.
- The count tells active and archived meals apart, so it fits what the library shows.

Library:

- The tags that filter the list are visible above it and can be removed there with a tap, also while the filters are closed.

Tags are not created on the tags page, and categories still only there.

## Open questions
