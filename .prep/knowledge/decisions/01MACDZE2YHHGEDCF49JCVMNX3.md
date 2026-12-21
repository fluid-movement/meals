---
type: decision
title: build:cli and the Docker image left unchanged
description: '`build:cli` only bundles.'
date: "2026-12-21"
issue: 01MACDVGJNCS778ZD5TK4K5SA3
scope:
  - package.json
  - Dockerfile
  - .dockerignore
---

The README documents `node --env-file-if-exists=.env dist/cli.js` for local use of the bundle. I ran that form from a temp directory with a temp `.env`, and it worked. The in-image `cli` wrapper has no env-file flag, so deployed behaviour is unchanged. `.dockerignore` already excludes `.env` and `.env.*` (except `.env.example`), so I made no change there.
