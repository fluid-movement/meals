---
type: decision
title: 'Testing: small suite, real SQLite via createDb factory, few e2e flows'
description: 'Vitest server project for pure logic and data modules against a throwaway SQLite file with real migrations (no DB mocks). The scaffold provides createDb(path); every data module function takes a db argument (never a global db) so tests pass their own temp file via src/lib/server/test/db.ts. Household-scoping tests for every query and for every id referenced in a write; injected today (YYYY-MM-DD) and random source. Client component tests only for interaction-heavy components. A handful of Playwright e2e flows (login guard, create meal, plan it, heart, import dry run) on a temp DB: webServer seeds only the schema, the auth issue seeds the login user. No vote logic exists. Logic issues ship their tests with the change. AGENTS.md Testing section is updated to match by the scaffold issue.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MAC01X0V5FHPAMPNSAHXND8Y
---


