---
type: decision
title: 'Compose: postgres:18.7 on 127.0.0.1:54329; app profile on 127.0.0.1:3300'
description: '- **Version:** the current stable major is 18, so the image is pinned to 18.7.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - docker-compose.yml
  - package.json
---

The volume is mounted at `/var/lib/postgresql`, the PG18 image layout.
- **Ports:** 5432 and 3000 are already in use on this machine by other projects, hence 54329 and 3300.
- **Scripts:** `db:up` is `docker compose up -d --wait db`, `db:down` is `docker compose down`, and `db:reset` is `down -v` then `up`. `pnpm dev` is now plain `vite dev`.
