---
title: Import and export of meals (JSON, schema, dry run, merge modes)
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24RMC5VX40HXJB0CD22Y
  - 01MABZ25MF1DC6QMTB990VB9XR
  - 01MABZ26323R3A11TE7TRXRNM9
priority: high
---

Implement per the import/export decision: versioned JSON {format:'meal-inspo', version:1}, a published JSON Schema file in the repo plus zod validation (zod is the source of truth; meal fields reuse the shared meal zod schema from the meals issue, so URLs accept only http/https).

Two formats:
- Agent format: meals with name, urls[], book, page, notes, effort, times, servings, tags as strings or {name, category}, optional externalId. No server ids.
- Full backup format: everything in the agent format plus liked, archivedAt, createdAt, tag categories, tag aliases, open requests (meal ref, note, requestedAt) and planned items (date, slot, meal ref, sort order, note). Rows reference each other by ids local to the file.

Export: download both formats from the Daten page (Mehr menu).

Import UI: upload, dry run, preview (new/duplicate/conflict, per-row errors), confirm, all writes in one transaction. Dedupe by externalId, then normalized name, then normalized URL (shared normalizers). Merge modes skip (default) / merge (union tags and URLs, fill blanks, never overwrite non-empty) / overwrite. Tags resolve through resolveTag (aliases included).

Full re-import (restore): allowed only into a household with no meals (otherwise refused with a German message; merging a backup into a populated household is out of scope). It ignores incoming ids and household, creates new ids and remaps every reference (meals, tags, categories, aliases, requests, planned items), sets cook_user_id and requested_by to NULL, and restores liked and archivedAt.

Limits: request body capped at 5 MB (set explicitly: adapter-node BODY_SIZE_LIMIT in the Dockerfile/env high enough, plus an explicit check in the import endpoint) and at most 2000 meals and 20000 planned items per file; over the limit the import is refused with a clear error and writes nothing.

## Open questions
