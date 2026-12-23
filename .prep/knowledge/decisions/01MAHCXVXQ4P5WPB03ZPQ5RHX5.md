---
type: decision
title: 'In development: all data is ephemeral, migrations may drop or rebuild anything'
description: The user said on 2026-12-23 that all live data may be deleted and the whole database rebuilt. No backfill, no staged column removal, no compatibility with older exports, until the user says otherwise. Replaces the first part of 01MAFMCJ92BMP00V88B2BD5ZR4; the check for skipped migrations stays.
date: "2026-12-23"
scope:
  - '**'
---


