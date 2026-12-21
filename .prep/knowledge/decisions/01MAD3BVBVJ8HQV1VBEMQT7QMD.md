---
type: decision
title: The emoji scanner is pure; only the guard reads src
description: '`emojiHits(files)` takes `{path, text}` entries, so the planted-emoji test needs no files on disk, and `sourceFiles(root)` walks src for the real guard.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/server/test/emoji-scan.ts
  - src/lib/no-emoji.spec.ts
---

The skip rules are:
- `*.spec|test.(js|ts)` files.
- Any path segment containing "fixture". That covers `import-export/fixtures/` and `server/metadata.fixtures/`, which hold user-data samples.

Only the two `src/cli/password-input.spec.ts` lines contain emojis today.
