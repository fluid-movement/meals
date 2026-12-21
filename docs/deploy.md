# Deploying meal-inspo on Coolify

The app is one container built from the `Dockerfile`. All state lives in one SQLite file,
`DATA_DIR/app.db` (`/data/app.db` in the image). Meal images are external URLs only, so the
database is the only thing to back up (see [Backups](#backups)). The JSON full export in the app
stays available as a human-readable second copy.

Steps marked **(manual)** need access to Coolify or the server and are done by you; nothing in this
repository changes them.

## Local trial

```sh
BETTER_AUTH_SECRET=$(openssl rand -base64 32) ALLOW_EMPTY_DB=1 docker compose up --build
docker compose exec app cli user create anna --name Anna
```

Open <http://localhost:3000>. The named volume `data` holds `/data`; remove `ALLOW_EMPTY_DB` once
`app.db` exists.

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
      `openssl rand -base64 32`). In Coolify leave _Build Variable_ unchecked for it; the build
      needs no environment at all.
- [ ] **`BODY_SIZE_LIMIT`:** `6M` is set in the image (it must stay above the 5 MB import limit). Do
      not override it, or set it to at least `6M`.
- [ ] Optional: `APP_TIMEZONE` (default `Europe/Berlin`).
- [ ] **Users:** created only via the CLI in the running container:
      `docker exec -it <container> cli user create anna --name Anna` (see the README for
      all user commands). On Coolify, use the container's _Terminal_ tab or `docker ps` on the server
      to find the container name.

## Backups

The app has no backup code. Use Coolify's persistent storage backup / volume backup for `/data`.

To restore: stop the app, replace `app.db` in the volume with the backup copy (delete `app.db-wal`
and `app.db-shm`), then start the app. If the backup is older than the current code, the app
snapshots it to `/data/backups/pre-migrate-*.db` and applies the pending migrations on startup.
Check `https://<domain>/healthz`, then log in.

## Verification after setup (manual)

- [ ] Deploy, create a user, add a meal, redeploy: the meal is still there (persistent storage works).
- [ ] Restore a real volume backup following the steps above, then log in.
