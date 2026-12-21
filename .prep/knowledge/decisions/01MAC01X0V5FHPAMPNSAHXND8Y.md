---
type: decision
title: 'Testing: small suite, real SQLite, few e2e flows'
description: Vitest server project for pure logic and data modules against a throwaway SQLite file with real migrations (no DB mocks), with household-scoping tests for queries and injected today/random. Client component tests only for interaction-heavy components. A handful of Playwright e2e flows (login guard, create meal, plan it, heart, import dry run) on a seeded temp DB. Logic issues ship their tests with the change. Recorded in AGENTS.md.
date: "2026-12-21"
scope:
  - '**'
---


