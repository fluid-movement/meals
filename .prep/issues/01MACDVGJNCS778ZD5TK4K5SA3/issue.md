---
title: CLI loads .env locally, works deployed
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

## Requirement

`pnpm cli ...` fails locally with "BETTER_AUTH_SECRET is not set" because tsx does not load `.env` (vite does for `pnpm dev`). Make the CLI work both locally and deployed:
- Local: the `cli` script in package.json loads `.env` automatically if present (Node 24 `--env-file-if-exists=.env`, passed through tsx or via NODE_OPTIONS; verify the exact working form by running it). Also apply to `build:cli` + `node dist/cli.js` usage documented in the README (document `node --env-file-if-exists=.env dist/cli.js`).
- Deployed: unchanged behaviour; the container's real environment variables win (an env file never overrides variables already set in the process, check that this is how --env-file behaves and that no .env is baked into the image; .dockerignore must exclude .env).
- Update README "Managing users" and the CLI error message to say where the secret comes from (.env locally, container env when deployed).

## Context

package.json script `cli` ("tsx src/cli/index.ts"), `build:cli`, src/cli/index.ts (env check producing the error), README.md "Managing users", .dockerignore, .env.example. Test: a unit/spec that spawns the CLI is not needed; verify manually by running `pnpm cli user list` with BETTER_AUTH_SECRET only in a temp .env and a temp DATA_DIR, and with the variable set in the process env and a different value in .env (process env must win).

## Open questions
