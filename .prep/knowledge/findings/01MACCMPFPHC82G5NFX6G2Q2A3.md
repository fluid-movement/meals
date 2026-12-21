---
type: finding
title: npx fails inside the repo
description: '`npx` run from the repo root errors with EBADDEVENGINES because devEngines requires pnpm.'
date: "2026-12-21"
issue: 01MABZ27CQ1PJ2DF9RE41EWB21
---

I ran the ajv command from another directory. Run from the repo root, the skill's command would hit the same error, so I did not verify it there. The three examples validate, and a file with `effort: 9` is rejected ("must match exactly one schema in oneOf").
