---
type: finding
title: '`components.json` can keep `"lib": "#lib"` without the `"#lib"` import'
description: 'Read in `node_modules/shadcn-svelte/dist/index.mjs`: the CLI derives `#lib` from the presence of `#lib/*` and validates the alias by resolving `#lib/noop.js`, which `#lib/*` matches.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
---

The CLI itself was not run.
