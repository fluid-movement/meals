---
title: 'Cookbooks: an entry of their own, selected in the meal form, listed under Quellen'
kind: code
parent: 01MAHCQKCBEJJSH8EADP9F2K0Y
depends_on:
  - 01MAHCQKFX0B31SRVTYZZ8KSTF
priority: high
---

Cookbooks are entries of their own, and a meal selects one of them.

- A new page "Quellen", in the "Mehr" menu, lists the cookbooks with their author and the number of meals saved from each. There you add a cookbook (title, optional author), change it and delete it.
- Tapping a cookbook shows the meals saved from it. From there you get to the meal.
- The meal form has a selection of the cookbooks (or none) and a field for the page, instead of the free text for the title. Cookbooks are added only on the page "Quellen"; when there are none yet, the form says so and links there.
- The meal page shows cookbook and page as before, and the cookbook leads to its page in "Quellen".
- Two cookbooks with the same title (case, spaces and umlauts do not count) are refused with a message.
- Deleting a cookbook asks first and says how many meals it concerns. The meals stay; they lose cookbook and page.
- Import and export still work: a meals file names the cookbook by title, and one that does not exist yet is created, which the preview shows. A backup carries the cookbooks with their authors, also those without meals.

## Open questions
