# Deploying meal-inspo on Coolify

The app is one container built from the `Dockerfile`. All state lives in one SQLite file,
`DATA_DIR/app.db` (`/data/app.db` in the image). Meal images are external URLs only, so the
database is the only thing to back up. The JSON full export in the app stays available as a
human-readable second copy.

Steps marked **(manual)** need access to Coolify, the server or the S3 provider and are done by
you; nothing in this repository changes them.

## Local trial

```sh
BETTER_AUTH_SECRET=$(openssl rand -base64 32) ALLOW_EMPTY_DB=1 docker compose up --build
docker compose exec app cli user create anna@example.com --name Anna
```

Open <http://localhost:3000>. The named volume `data` holds `/data`; remove `ALLOW_EMPTY_DB` once
`app.db` exists. Set the `S3_*` variables in your shell to try `docker compose exec app cli backup`.

## Coolify settings checklist (manual)

- [ ] **Build pack:** Dockerfile (repository root `Dockerfile`, no build arguments needed).
- [ ] **Port:** exposed port `3000`.
- [ ] **Persistent storage:** add a volume mount with destination `/data` (= `DATA_DIR`, already set
      in the image). Without it every redeploy starts empty; the app refuses to start on a missing
      `app.db` unless `ALLOW_EMPTY_DB=1`.
- [ ] **First deploy only:** set `ALLOW_EMPTY_DB=1`, deploy, check that `/data/app.db` exists, then
      **delete the variable** and redeploy. Leaving it set would silently create an empty database
      if the volume ever goes missing.
- [ ] **Rolling updates off:** only one container may use the SQLite file at a time (migrations run
      at startup). Coolify starts the new container before stopping the old one when it can do a
      rolling update. Turn on _Advanced → Consistent Container Name_ (Coolify documents that this
      disables rolling updates); check the deployment log of the next redeploy shows the old
      container being stopped before the new one starts. Coolify's labels for this setting may
      differ between versions.
- [ ] **Healthcheck:** enabled, path `/healthz`, port `3000`. The image ships a Dockerfile
      `HEALTHCHECK` on `/healthz` (the slim image has no curl or wget, so it uses node); Coolify
      uses a Dockerfile healthcheck when one is present. `/healthz` answers `ok` once the DB is
      open and `503` otherwise.
- [ ] **Domain / `ORIGIN`:** `ORIGIN` must be exactly the public https URL, e.g.
      `https://meals.example.com` (scheme and host, no trailing slash, no path). It must match the
      domain configured in Coolify, or sign-in fails the origin check.
- [ ] **Runtime variables, not build-time:** `BETTER_AUTH_SECRET` (32+ characters,
      `openssl rand -base64 32`), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` and the other `S3_*`
      variables. In Coolify leave _Build Variable_ unchecked for all of them; the build needs no
      environment at all.
- [ ] **`BODY_SIZE_LIMIT`:** `6M` is set in the image (it must stay above the 5 MB import limit). Do
      not override it, or set it to at least `6M`.
- [ ] Optional: `APP_TIMEZONE` (default `Europe/Berlin`).
- [ ] **Scheduled task:** _Scheduled Tasks → Add_: name `backup`, command `cli backup`, frequency
      nightly, e.g. `30 2 * * *`, container: the app. It runs inside the app container with its
      environment.
- [ ] **Failure notifications on:** in _Notifications_ enable a channel (email, Telegram, ...) and
      the event for scheduled task failures. `cli backup` exits non-zero on any failure.
- [ ] **Dead-man check (recommended):** create a check at a service such as healthchecks.io with a
      daily period and set its URL as `BACKUP_PING_URL`. The backup calls it (GET) only after a
      successful upload, so a backup that never runs also alerts.
- [ ] **Users:** created only via the CLI in the running container:
      `docker exec -it <container> cli user create anna@example.com --name Anna` (see the README for
      all user commands). On Coolify, use the container's _Terminal_ tab or `docker ps` on the server
      to find the container name.

## Backup variables

| Variable               | Required | Meaning                                                                   |
| ---------------------- | -------- | ------------------------------------------------------------------------- |
| `S3_ENDPOINT`          | yes      | S3 API URL, e.g. `https://s3.eu-central-1.amazonaws.com` or provider URL  |
| `S3_REGION`            | yes      | Region of the bucket (`auto` or any value for providers that ignore it)   |
| `S3_BUCKET`            | yes      | Bucket name                                                               |
| `S3_ACCESS_KEY_ID`     | yes      | Access key of the backup-only credentials                                 |
| `S3_SECRET_ACCESS_KEY` | yes      | Secret of the backup-only credentials                                     |
| `S3_SSE`               | no       | Server-side encryption sent with each upload, e.g. `AES256` or `aws:kms`  |
| `BACKUP_PING_URL`      | no       | URL called (GET) after a successful upload; a failing ping fails the task |

## What `cli backup` does

1. `VACUUM INTO` a consistent copy of `DATA_DIR/app.db` (safe while the app is running and
   writing; includes data still in the WAL).
2. `PRAGMA integrity_check` on the copy, then gzip it to
   `DATA_DIR/backups/app-<UTC timestamp>.db.gz`, e.g. `app-20261221T023000Z.db.gz`.
3. Upload it to `s3://$S3_BUCKET/backups/app-<UTC timestamp>.db.gz` (path-style requests).
4. Delete local `app-*.db.gz` copies older than 7 days. The `pre-migrate-*.db` snapshots in the same
   folder are managed by the app and left alone.
5. Call `BACKUP_PING_URL`, if set.

Any failure prints `Error: ...` and exits with status 1. A copy that was written locally stays in
`DATA_DIR/backups` even when the upload fails.

## S3 bucket (manual)

- **Retention:** add a lifecycle rule on the `backups/` prefix that expires objects after e.g. 30
  days. The app never deletes remote backups.
- **Encryption:** enable default server-side encryption on the bucket (and/or set `S3_SSE`).
- **Least privilege:** dedicated credentials allowed only `s3:PutObject` and `s3:ListBucket` on the
  `backups/` prefix of this bucket; no delete permission if the provider allows that. Example AWS
  policy:

  ```json
  {
  	"Version": "2012-10-17",
  	"Statement": [
  		{
  			"Effect": "Allow",
  			"Action": "s3:PutObject",
  			"Resource": "arn:aws:s3:::BUCKET/backups/*"
  		},
  		{
  			"Effect": "Allow",
  			"Action": "s3:ListBucket",
  			"Resource": "arn:aws:s3:::BUCKET",
  			"Condition": { "StringLike": { "s3:prefix": "backups/*" } }
  		}
  	]
  }
  ```

  Downloading for a restore is done with separate (your own) credentials.

## Restore runbook

`cli restore <backup file> --confirm` accepts a `.db.gz` from the backup or a plain `.db`. It
decompresses to a temp file next to `app.db`, runs `PRAGMA integrity_check` (and stops without
touching anything if that fails), deletes `app.db-wal` and `app.db-shm`, and replaces `app.db`. The
current `app.db` is overwritten: if it may still be needed, copy it out of the volume first.

1. **Get the backup file** onto the server, e.g. download `backups/app-<timestamp>.db.gz` from the
   bucket into `~/restore/` (or use one from `/data/backups` in the volume).
2. **Find the volume and image** (on the server):
   `docker ps -a --format '{{.Names}} {{.Image}}'` and `docker volume ls`. Coolify names the volume
   after the application; the mount destination is `/data`.
3. **Stop the app** in Coolify (_Stop_). Do not start a restore while it is running.
4. **Run the restore** in a one-off container on the same volume:

   ```sh
   docker run --rm -v <volume>:/data -v ~/restore:/restore:ro <image> \
     cli restore /restore/app-20261221T023000Z.db.gz --confirm
   ```

   For a copy already in the volume: `cli restore /data/backups/app-<timestamp>.db.gz --confirm`.
   The command needs only `DATA_DIR`, which the image sets to `/data`.

5. **Start the app** in Coolify. If the backup is older than the current code, the app snapshots it
   to `/data/backups/pre-migrate-*.db` and applies the pending migrations on startup.
6. **Check:** `https://<domain>/healthz` returns `ok`, then log in and look at a few meals and the
   plan.

## Verification after setup (manual)

- [ ] Deploy, create a user, add a meal, redeploy: the meal is still there (persistent storage works).
- [ ] Run the `backup` scheduled task once by hand (or wait a night): the task log shows `uploaded`,
      the object is in the bucket, the dead-man check got its ping.
- [ ] Perform one restore from a real backup following the runbook above, then log in.
