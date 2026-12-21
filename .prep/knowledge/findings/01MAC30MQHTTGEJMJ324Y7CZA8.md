---
type: finding
title: Lint needed tooling ignores and two reformatted files
description: '`pnpm lint` already failed at HEAD, for three reasons: - prettier flagged `.prep/`, `.agents/` and `skills-lock.json`; - eslint''s project service flagged files under `.agents/`; - `src/lib/utils.ts` and `src/routes/layout.css` used double quotes.'
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
---

To fix it I:
- added `/.prep/`, `/.agents/`, `/.claude/` and `skills-lock.json` to `.prettierignore`;
- added an eslint `ignores` entry for those directories;
- added `e2e` and `scripts` to `tsconfig.json`'s include;
- prettier-formatted the two files (quote style only).
