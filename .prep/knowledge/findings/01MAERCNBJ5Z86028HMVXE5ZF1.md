---
type: finding
title: Fixes from the early audit that hold
description: '- Parallel plan writes: 48 adds and 36 mixed removes and reorders, no failure, and the order stays contiguous.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

- Database down (through a proxy, the shared database was not touched): the open plan stays with the banner, `/meals` loads from the cache, `/search` shows the German error page, `/healthz` is 503, and everything recovers. The log contains neither the session token nor query parameters.
- Hung database: `/healthz` answers 503 after 3.0 s. After traffic, SIGTERM exits with code 0 within a second.
- Out-of-range numbers, NUL characters and a 400 kB name give 400. The import rejects `servings: 3e9` and 100,000 tags (18 ms).
- A partner's change appears on focus on `/plan/[date]` and `/search`. The CLI rejects a 130-character password.
- By reading only: the compose secret default and the `APP_TIMEZONE` default in the Dockerfile.
- Not checked again: finding 4 (tags deleted meanwhile), focus refresh on `/stats`, and the limit on links per meal. The unit and e2e suites passed.
