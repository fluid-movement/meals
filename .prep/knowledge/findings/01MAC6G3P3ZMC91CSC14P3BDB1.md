---
type: finding
title: The JSON Schema does not limit URLs to http and https
description: '`z.toJSONSchema` renders the shared `httpUrl` as `format: uri` with no protocol restriction.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
---

The http/https rule is enforced only by zod, which is the source of truth; the tests cover `javascript:`.
