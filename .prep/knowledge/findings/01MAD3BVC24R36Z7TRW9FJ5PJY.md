---
type: finding
title: No emojis outside components and routes
description: After the previous issues, the manifest, `src/app.html`, the skills/meal-import examples, e2e and seed text were already emoji-free.
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
---

A scan with `\p{Extended_Pictographic}`, U+FE0F and U+200D over src, static, skills, e2e and scripts found hits only in Svelte files, de.ts (`slotEmoji`), `src/lib/sw/offline.ts` and two CLI specs. No test or e2e asserted emoji text, so none needed updating.
