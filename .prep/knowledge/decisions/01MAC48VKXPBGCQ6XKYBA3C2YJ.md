---
type: decision
title: Image URLs are https-only in the schema and again at render time
description: '- `httpsUrl` validates on input.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/meal-schema.ts
---

- `isHttpsUrl()` guards every `<img src>`, because import or older data could bypass the form.
- Images use `referrerpolicy="no-referrer"`.
