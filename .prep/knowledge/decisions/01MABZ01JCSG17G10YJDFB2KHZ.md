---
type: decision
title: 'Stack: SvelteKit, SQLite via better-sqlite3 + Drizzle, Docker on Coolify'
description: 'SvelteKit + shadcn-svelte UI. SQLite (WAL, foreign_keys on) via better-sqlite3 and Drizzle, file on a persistent volume, drizzle-kit migrations at startup, single app instance. Nightly sqlite .backup (never plain cp) pushed to S3, plus the JSON export as a human-readable backup. Chosen over Postgres: no extra service needed for two users. (Agent research was from memory, verify library versions before pinning.)'
date: "2026-12-21"
scope:
  - '**'
---


