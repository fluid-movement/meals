---
type: finding
title: '`dev` comes from `$app/env` in this Kit version, not `$app/environment`'
description: '`import { dev } from ''$app/environment''` failed `pnpm check` ("Cannot find module").'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---

Kit 3.5.3 exports `browser, dev, building, version` from `$app/env` (`node_modules/@sveltejs/kit/src/runtime/app/env/index.js`), and the worker already imports `version` from there.
