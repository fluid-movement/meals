---
title: Remove app-level backup/restore code (backups are infra-level)
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

## Requirement

Remove all app-level backup functionality. Backups are handled at infrastructure level (a persistent volume in Coolify with Coolify's own volume backup). Remove completely, no dead code, no leftovers:
- `cli backup` (src/cli/backup.ts and its spec), the S3 upload, `@aws-sdk/client-s3` (and any other dependency only used by it) from package.json and the lockfile, `BACKUP_PING_URL`, all `S3_*` variables, and the local backup retention/pruning.
- `cli restore` (src/cli/restore.ts and spec): it only existed to restore app-made backups; restoring is now done on the infra level. Remove its usage text too.
- KEEP the automatic pre-migration snapshot taken at startup (`VACUUM INTO` DATA_DIR/backups/pre-migrate-*.db, keep last 5): it is migration safety, not a backup feature, and is covered by the scaffold decisions. KEEP `ALLOW_EMPTY_DB` and the missing-mount protection.
- Docs: rewrite docs/deploy.md and README: drop the backup variables table, "What cli backup does", S3 bucket section, scheduled-task/ping steps and the restore runbook; keep the Coolify checklist (DATA_DIR persistent storage mounted at /data, ALLOW_EMPTY_DB on first deploy only, rolling updates off, /healthz healthcheck, ORIGIN exact https URL, runtime-only secrets) and add a short section "Backups: use Coolify's persistent storage backup / volume backup for /data; to restore, stop the app, replace app.db (delete -wal/-shm), start". Keep BODY_SIZE_LIMIT (needed for the 5 MB import).
- `.env.example`, Dockerfile, docker-compose, `.dockerignore`, scripts, tests and e2e: remove every backup/S3 reference. grep -ri 'backup\|s3\|aws\|ping' to find them (the pre-migrate snapshot references stay).
- Update the deployment issue's knowledge: record a decision that backups are infra-level (Coolify volume backup), not in the app.

## Context

src/cli/{backup.ts,backup.spec.ts,restore.ts,index.ts,commands.ts}, package.json deps, docs/deploy.md, README.md, Dockerfile, docker-compose.yml, .env.example, src/lib/server migration snapshot (keep). Prior decisions on deployment/backups in prep knowledge find backup should be superseded by the new decision.

## Open questions
