---
type: decision
title: 'Stack: SvelteKit, Drizzle on better-sqlite3, Node 24 LTS, Docker on Coolify'
description: 'drizzle-orm 0.45 has no node-sqlite driver (drizzle-orm/node-sqlite is not exported), so the scaffold DB layer cannot run as planned. Use better-sqlite3 with drizzle-orm/better-sqlite3 (stable, widely used) instead of the drizzle 1.x beta. Pin the Docker base image to Node 24 LTS so better-sqlite3 prebuilt binaries exist; do not use Node 26. Install pnpm explicitly in the Dockerfile (corepack is not bundled in newer Node). Everything else from the earlier stack decision stands: SvelteKit 3, Better Auth, adapter-node, Coolify.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZB7FC944M8J1MTFJ8FRG5
---


