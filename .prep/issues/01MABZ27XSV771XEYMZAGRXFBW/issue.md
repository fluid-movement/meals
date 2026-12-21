---
title: Deployment on Coolify and nightly SQLite backups
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
  - 01MABZ246D0NJ3M1V8D0S6S24R
---

Deploy docs and config for Coolify plus nightly SQLite backups to S3-compatible storage, and a tested restore path.

Backup (Node, no shell tools): a `cli backup` subcommand in the bundled CLI takes a consistent copy with better-sqlite3's backup API (or VACUUM INTO) into DATA_DIR/backups/app-<UTC timestamp>.db, gzips it, uploads it with @aws-sdk/client-s3 (env S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, optional S3_SSE for server-side encryption), prunes local copies older than 7 days, and exits non-zero on any failure. Optional BACKUP_PING_URL is called on success so an external dead-man check notices missed runs. It runs as a Coolify scheduled task (`cli backup`, nightly) in the app container. Images need no backup: meal images are external URLs only (v1 never stores image files). The JSON full export stays available as a human-readable second copy.

Restore: `cli restore <backup file> --confirm` (or a documented manual sequence) for use while the app is stopped, e.g. via `docker run --rm -v <volume>:/data <image> cli restore ...`: decompress to a temp file, run PRAGMA integrity_check, replace DATA_DIR/app.db, delete app.db-wal and app.db-shm, then start the app. Runbook in docs/deploy.md: stop app, run restore, start app, check /healthz and log in.

docs/deploy.md also holds a Coolify settings checklist: build pack Dockerfile; persistent storage mapped to DATA_DIR (/data); first deploy with ALLOW_EMPTY_DB=1 then remove it; rolling updates off (one container at a time on the SQLite file); healthcheck path /healthz; ORIGIN exactly the public https URL; BETTER_AUTH_SECRET and S3 credentials as runtime (not build-time) variables; BODY_SIZE_LIMIT as set by the import issue; scheduled task `cli backup` with failure notifications on; creating users via `docker exec <container> cli user create`. S3 notes: bucket lifecycle rule for retention (e.g. 30 days), server-side encryption on, least-privilege credentials (put/list on the backup prefix only, no delete if the provider allows).

Steps that need Coolify or S3 access are manual for the user and are listed as such.

## Open questions
