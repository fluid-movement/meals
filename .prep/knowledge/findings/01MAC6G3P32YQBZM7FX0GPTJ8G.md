---
type: finding
title: adapter-node's default body limit is 512K
description: '`node_modules/@sveltejs/adapter-node/src/handler.js` defaults `BODY_SIZE_LIMIT` to `512K`, and `parse_as_bytes` accepts the K, M and G suffixes.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
---

Without the Dockerfile setting, any import over 512 KB would fail before reaching the endpoint.
