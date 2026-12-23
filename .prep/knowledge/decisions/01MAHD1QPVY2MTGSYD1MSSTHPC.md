---
type: decision
title: '`docs/deploy.md` follows the new migration rule'
description: The brief names only AGENTS.md, but the deploy guide still demanded that every migration works with the previous release.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
scope:
  - docs/deploy.md
---

It now says that a migration may drop anything, and that the old container of a rolling update, or a rolled back release, may fail on the new schema.
