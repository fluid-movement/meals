---
type: decision
title: '`normalizeUrl` keeps scheme, path case, other params and the fragment'
description: '- It only does what the brief lists: - lowercase host - strip `www.` - remove `utm_*` and a fixed list of click-id params (fbclid, gclid, msclkid, mc_cid, igshid, _ga, …) - strip trailing slashes - Query params are not reordered.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/normalize.ts
---

- Unparseable input is returned trimmed rather than throwing, so callers can normalize before validating.
