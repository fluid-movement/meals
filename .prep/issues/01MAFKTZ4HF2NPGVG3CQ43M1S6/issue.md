---
title: 'Import and restore: no meal lost, the dry run tells the truth, every export can be restored'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTYJRBAZW401FW1W1WT2P
priority: high
---

Import and export can be trusted.

- No import loses or silently changes a stored meal. One stored meal is changed by at most one row of a file.
- Two meals are the same if their import ID or their name matches; an active meal comes before an archived one. A shared recipe link does not make them the same: a row that matches a stored meal by link alone is reported as a conflict and not written.
- The dry run fails exactly when the real import would, and shows what the import would create.
- Any error in the file means nothing is written, with a German message that names the row.
- What the app exports, it can restore, up to the import limit of 5 MB.
- An import row that matches an archived meal leaves it archived, and the report says so.
- The new-meal form warns about the same name by the same rule.

## Open questions
