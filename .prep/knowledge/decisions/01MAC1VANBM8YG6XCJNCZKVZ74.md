---
type: decision
title: Meal images are external https URLs only in v1
description: meal.image stores an external https URL (from og:image/JSON-LD or typed in). v1 never downloads or stores image files, so DATA_DIR holds only the DB and backups and no image backup is needed. CSP img-src allows https:.
date: "2026-12-21"
scope:
  - '**'
---


