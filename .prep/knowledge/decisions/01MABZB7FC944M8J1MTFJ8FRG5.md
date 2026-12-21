---
type: decision
title: 'Stack: SvelteKit, Drizzle on node:sqlite, Docker on Coolify (scaffold as created)'
description: 'Keep the sv-create scaffold: SvelteKit 3, Svelte 5 runes, Tailwind 4, shadcn-svelte (maia, hugeicons), Drizzle ORM on Node''s built-in node:sqlite (drizzle-orm/node-sqlite, no native module), vitest (browser client + node server projects), Playwright e2e, pnpm 12, Node 26. SQLite with WAL and foreign_keys on, DB file on a persistent volume, migrations applied at startup, single app instance. Nightly sqlite backup (VACUUM INTO or .backup, never plain cp) pushed to S3, plus the JSON export. Adapter-auto must be replaced by adapter-node for Docker.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZ01JCSG17G10YJDFB2KHZ
---


