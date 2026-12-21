---
type: finding
title: Remaining `aws-sdk` strings in the lockfile are not from this code
description: '`pnpm-lock.yaml` still mentions `@aws-sdk/client-rds-data` in drizzle-orm''s optional peer entries.'
date: "2026-12-21"
issue: 01MACE23P0PB6JTDXY46N45PZF
---

The `@aws-sdk/client-s3` dependency and the packages only it pulled in are gone (about 300 lines removed). I regenerated the lockfile with `pnpm install --lockfile-only`.
