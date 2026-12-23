---
title: One lock and one transaction for every write to household data
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTX736E1HVDQFWP79XNHD
priority: high
---

Everything the two do at the same time ends in a correct state.

- When both save at once, no change is half stored, nothing deadlocks, and no error page appears. That includes the case that still fails today: a tag gets a category while the partner deletes that category.
- What is reported as saved is stored; what is refused left nothing behind.
- Undoing a removal puts the planned item back in its old place.
- Search finds the same meals as before, typos included.
- Deleting or moving a user with the CLI follows the same rule as the app.

## Open questions
