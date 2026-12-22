---
type: decision
title: Which Alerts carry `role="alert"`
description: Alert renders `role="alert"`, and callers can override it because `{...restProps}` comes after it.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

- **Destructive Alerts, keeping `role="alert"`:**
  - the login error (still exactly one on a failed login)
  - the form errors on /meals/new and /meals/[id]/edit
  - the tags dialog error line, which already had `role="alert"`
  - `report.error` and the import error list on /settings/data
- **Duplicate box on /meals/new:** it already had `role="alert"`, so it stays an alert (warning variant).
- **`backupNotice`:** uses `role="status"`.
- **Not changed:** the archived notice on the meal page (already `role="status"`, a card-style row with a button) and the /tags suggestions panel (not an alert). No page banner was added to /tags.
