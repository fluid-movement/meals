---
title: Meal form without times, servings and pictures; links only in the more section
kind: code
parent: 01MAHCQKCBEJJSH8EADP9F2K0Y
tags:
  - ui
priority: high
---

The meal form and the app lose what is not used.

- Vorbereitung, Kochzeit, Portionen and Bild-Link are gone from the meal form, the meal page, the lists, the import and export and the link prefill. Aufwand stays.
- The app shows no meal pictures any more, in no list and not on the meal page, and no placeholder in their place. A pasted recipe link brings none.
- The filter by time is gone everywhere. The filter by Aufwand stays.
- The button "Link einfügen" above the "more" section is gone. Links are only a field in that section. Pasting a link there still fills an empty name and offers tags.

The columns and their contents are dropped from the database. The data is ephemeral, nothing has to be kept.

## Open questions
