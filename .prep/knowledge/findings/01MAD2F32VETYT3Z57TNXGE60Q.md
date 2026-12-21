---
type: finding
title: adapter-node serves /service-worker.js without Cache-Control
description: '`curl -I http://localhost:5199/service-worker.js` against `node build` returned 200 with `content-type: text/javascript` and no `cache-control`.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---

adapter-node only sets `public,max-age=31536000,immutable` for `/_app/immutable/` (`node_modules/@sveltejs/adapter-node/src/static.js:98-101`). SW updates are therefore not delayed by HTTP caching. The built `service-worker.js` is a classic script with no `import` statements.
