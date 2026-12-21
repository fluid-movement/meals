---
type: decision
title: The JSON Schema is generated and checked by a test
description: '`pnpm schema:generate` writes the file with `z.toJSONSchema(…, {io:''input''})` and then runs prettier on it.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - scripts/generate-import-schema.ts
  - static/meal-inspo.schema.json
---

`schema.spec.ts` checks that the checked-in file deep-equals the generated one. In the meal row schema, `urls` gets `.default([])` so the JSON Schema shows the field as optional; runtime behaviour is unchanged because the preprocess already maps a missing value to `[]`.
