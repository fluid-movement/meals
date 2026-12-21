---
title: User management CLI for the deployed app
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
  - 01MABZ23TXRT6AT5VKRKQ3HMBK
priority: high
---

Users and the household are managed only through this CLI (no in-app path). Add a CLI entry bundled with esbuild into the Docker image and callable as `cli` (a small wrapper on PATH running node on the bundle), run via `docker exec <container> cli ...`.

Commands:
- user create <email> [--name] [--household <name|id>]: password from a no-echo prompt or --password-stdin; minimum password length 12 (same minPasswordLength passed to Better Auth). The first user creates a household; when exactly one household exists a new user joins it by default.
- user list
- user reset-password <email>: same password rules, also deletes all of that user's sessions.
- user delete <email> --confirm: deletes the user, their sessions and accounts. Household data stays: planned_item.cook_user_id and requested_meal.requested_by become NULL (FK SET NULL), eaten history is kept. Deleting the last user of a household leaves the household and its data in place.
- user link <email> --household <id>: moves the user to another household. Their data is not moved: everything they created stays with the old household; cook_user_id/requested_by references to them inside the old household are set to NULL; their sessions are deleted.

The CLI opens the existing DB (DATA_DIR/app.db) without running migrations and without creating it: if the file is missing or not migrated it exits with a clear error. It uses Better Auth's server-side context via the scaffold's createAuth(db, opts) (internal adapter and password hasher) so hashes match login. Same SQLite file (WAL, busy_timeout). Output in English.

Document in README under 'Managing users': the docker exec usage, and a one-off recovery path for when the app container will not start: `docker run --rm -v <volume>:/data -e DATA_DIR=/data -e BETTER_AUTH_SECRET=... <image> cli user list`.

## Open questions
