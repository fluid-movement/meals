---
type: decision
title: S3 client uses forcePathStyle and is built only from env
description: Path-style requests work with every S3-compatible provider (MinIO, Garage, R2, Hetzner).
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/backup.ts
---

`s3FromEnv` lists every missing `S3_*` variable at once. `runBackup` takes an injected `S3Like { send }` and `fetch`, so tests need no network.
