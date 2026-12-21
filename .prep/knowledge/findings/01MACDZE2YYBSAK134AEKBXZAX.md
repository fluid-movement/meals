---
type: finding
title: Process env wins over the env file
description: '`BETTER_AUTH_SECRET=zzz tsx --env-file-if-exists=.env -e ''console.log(process.env.BETTER_AUTH_SECRET)''` printed `zzz`, although the temp `.env` held a different value.'
date: "2026-12-21"
issue: 01MACDVGJNCS778ZD5TK4K5SA3
---

The flag does not override variables that are already set.
