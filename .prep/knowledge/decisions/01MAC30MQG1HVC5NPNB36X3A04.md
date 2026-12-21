---
type: decision
title: Dockerfile layout
description: '- Stages: base (with `npm i -g pnpm@12.30.1`), build (`pnpm install --frozen-lockfile` then `pnpm run build`), deps (`--prod`), runtime.'
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - Dockerfile
  - .dockerignore
---

- The runtime image holds `node_modules`, `build/`, `package.json` and `drizzle/`.
- The CLI stage and its COPY are commented placeholders for the CLI issue.
- `/data` is created and chowned to `node` (it is not a VOLUME), so a named volume mounted there is writable by the non-root user.
- python3/make/g++ are not installed, because better-sqlite3 13 ships N-API prebuilds for linux x64/arm64, glibc and musl.
