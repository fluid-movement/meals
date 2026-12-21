---
type: decision
title: 'Stack: SvelteKit, Drizzle on PostgreSQL (node-postgres), Node 24 LTS, Docker on Coolify'
description: 'Database is PostgreSQL via pg and drizzle-orm/node-postgres (see the PostgreSQL decision). Docker base image stays pinned to Node 24 LTS (not Node 26) for stability, not for native-module binaries. Install pnpm explicitly in the Dockerfile. Rest unchanged: SvelteKit 3, Better Auth, adapter-node, Coolify.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MAC1AT9ETCBBBTNWP669QQAY
---


