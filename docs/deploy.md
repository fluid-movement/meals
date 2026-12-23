# Deploying meal-inspo on Coolify

The app is one stateless container built from the `Dockerfile`, plus a PostgreSQL database that
Coolify runs as its own database resource. All state lives in that database; meal images are
external URLs only, so the database is the only thing to back up (see [Backups](#backups)). The
JSON full export in the app stays available as a human-readable second copy.

Steps marked **(manual)** need access to Coolify or the server and are done by you; nothing in this
repository changes them.

## Local trial of the production image

```sh
BETTER_AUTH_SECRET=$(openssl rand -base64 32) docker compose --profile app up --build
docker compose exec app cli user create anna --name Anna
```

Open <http://localhost:3300>. The `app` service runs the production image against the compose `db`
service (the same database `pnpm dev` uses).

## Coolify settings checklist (manual)

Database resource:

- [ ] **Create a PostgreSQL database** resource (version 18, matching `docker-compose.yml`) in the
      **same project and environment** as the app, so both share Coolify's internal network. No
      public port is needed.
- [ ] Copy its **internal connection URL** (`postgres://<user>:<password>@<internal host>:5432/<db>`).
      The first migration runs `CREATE EXTENSION IF NOT EXISTS pg_trgm`; Coolify's database user
      owns the database, which is enough (pg_trgm is a trusted extension).
- [ ] **Scheduled backups:** in the database resource, _Backups_ → add a schedule (e.g. daily),
      enable **S3** with your S3 storage, and set a retention (e.g. keep 14 local and 30 on S3).
      Run one backup manually and check that it reaches S3.

Application:

- [ ] **Build pack:** Dockerfile (repository root `Dockerfile`, no build arguments needed).
- [ ] **Port:** exposed port `3000`. No persistent storage / volume: the container is stateless.
- [ ] **Runtime variables, not build-time** (leave _Build Variable_ unchecked; the build needs no
      environment at all):
  - `DATABASE_URL`: the database's internal connection URL from above.
  - `BETTER_AUTH_SECRET`: 32+ characters, `openssl rand -base64 32`.
  - `ORIGIN`: exactly the public https URL, e.g. `https://meals.example.com` (scheme and host, no
    trailing slash, no path). It must match the domain configured in Coolify, or sign-in fails the
    origin check.
  - Optional: `APP_TIMEZONE`, an IANA zone for "today" before the browser has reported its own.
    The image sets `Europe/Berlin` as its default; outside the image, unset means UTC.
- [ ] **Healthcheck:** leave Coolify's own health check **off**. The image brings its `HEALTHCHECK`
      on `/healthz` (`SELECT 1`; `ok`, or `503` when the database is unreachable). Coolify's check
      needs curl or wget in the container, which the slim image lacks, so the deployment fails.
- [ ] **Rolling updates can stay on.** Migrations run at startup under a Postgres advisory lock, so
      an old and a new container starting side by side apply them exactly once. A container whose
      `DATABASE_URL` is wrong or unreachable exits at startup with a clear message, so Coolify keeps
      the old one running.
- [ ] **The proxy compresses pages.** After every tap or refresh of a page that opens offline, the app
      asks for it once more to keep its offline copy current (about 45 KB compressed for 300 meals,
      several times that without). Check with
      `curl -s -o /dev/null -D - -H 'Accept-Encoding: gzip' https://<domain>/login | grep -i content-encoding`;
      if nothing is printed, turn on gzip for the application in Coolify.
- [ ] **`BODY_SIZE_LIMIT`:** `6M` is set in the image (it must stay above the 5 MB import limit). Do
      not override it, or set it to at least `6M`.
- [ ] **Users:** created only via the CLI in the running container:
      `docker exec -it <container> cli user create anna --name Anna` (see the README for all user
      commands). On Coolify, use the container's _Terminal_ tab or `docker ps` on the server to find
      the container name. The CLI uses the container's `DATABASE_URL` and never runs migrations.

## Migrations

During a rolling update the old and the new container run side by side on the migrated schema, and a
rollback starts the old release on it. Therefore **every migration works with the previous release
still running**:

- A column or table that the previous release reads or writes is removed one release after its last
  use: first deploy the code that no longer uses it, then the migration that drops it.
- An index may go at once.

**The start stops with "Skipped migration: ..."** when a migration in the image is older than the
newest applied one and was never applied itself (typically from a parallel branch). Drizzle would
skip it silently. Nothing is applied in that case and Coolify keeps the old container running.
Generate the named file again with a newer date (remove its `.sql` file, snapshot and journal entry,
then `pnpm db:generate`) and deploy again. Extra applied migrations, as after a rollback, are fine.

## Backups

The app schedules no backups; Coolify's database backups (above) cover everything. The app's full
export ("Komplettes Backup") is a manual second copy: it restores only into a household without meals
and leaves out who cooks and who wished.

To restore: in the database resource, _Backups_ → pick a backup → _Restore_ (or import a dump via
_Import Backup_). Restart the app afterwards; if the backup is older than the current code, the app
applies the pending migrations on startup. Check `https://<domain>/healthz`, then log in.

## Verification after setup (manual)

- [ ] Deploy, create a user, add a meal, redeploy: the meal is still there.
- [ ] A scheduled backup ran and is listed on S3.
- [ ] Restore a backup into the database following the steps above, then log in.
