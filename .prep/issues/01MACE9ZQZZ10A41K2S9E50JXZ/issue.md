---
title: Rewrite README with concise project overview
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACE4FPPCYZ8TZM77E2AJESB
---

## Requirement

Rewrite README.md into a concise, accurate project README (the current one is the sv scaffold boilerplate plus appended sections). Target roughly 80-130 lines, English, no filler, no marketing tone, no emoji walls. Verify every claim against the code and package.json (do not describe features from memory; read the routes in src/routes, the CLI usage, docs/deploy.md, AGENTS.md, .env.example, Dockerfile).

Sections (keep each short):
- Title + one-paragraph pitch: private meal inspiration PWA for two people (German UI, playful design), what it does.
- Features: meals (tags/categories, search with include/exclude tags, URL metadata prefill), planner (days, fixed slots), requests queue, eaten history derived from the plan + heart likes, suggestions / "Surprise us", dashboard stats, JSON import/export, PWA (installable, offline reads, share target). Only list what actually exists.
- Design decisions worth knowing (the interesting bits): no voting in v1; history derived from the plan; household-scoped data; users and household managed only via CLI (no sign-up); images are external https URLs only; SQLite on a single volume, WAL, startup migrations with a pre-migration snapshot and a missing-mount guard (ALLOW_EMPTY_DB); backups handled on the infra level (Coolify volume backup).
- Stack: SvelteKit, Svelte 5, Tailwind 4, shadcn-svelte, Drizzle + better-sqlite3, Better Auth (username login), Node 24, Docker/Coolify.
- Local development quickstart: install, `.env` from .env.example, `pnpm dev` (creates and migrates ./data/app.db), `pnpm cli user create <username>` (mention --password-stdin), scripts for check/lint/test:unit/e2e (verify real script names).
- Managing users: the CLI commands, short (move details out of the README if long; keep the container variant `docker exec -it <container> cli ...`).
- Testing approach in 3-4 lines (Vitest server/client projects, real SQLite via createDb, Playwright e2e on a seeded temp DB).
- Deployment: pointer to docs/deploy.md, plus the docker compose local run.
- Project layout: a short tree of the important directories.
- Work tracking: one line that issues and decisions live in .prep (prep).

Remove: the sv boilerplate (create/recreate commands, "Adding features", "Building"), migration history notes ("migrations were regenerated"), and anything stale. Keep docs/deploy.md untouched except fixing a link if needed.

## Open questions
