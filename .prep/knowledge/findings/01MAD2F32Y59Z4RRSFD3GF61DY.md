---
type: finding
title: SvelteKit mask semantics
description: In `node_modules/@sveltejs/kit/src/runtime/server/respond.js:161-165` the server splits the mask into booleans with `node === '1'`.
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---

`render_data` uses `invalidated_data_nodes ?? all true`, so any missing digit is treated as a skip. The client sends one digit per layout or leaf node (`client.js:3630`).
