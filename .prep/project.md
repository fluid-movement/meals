---
schema: 1
id: 01MABXKR7RX8AC3GXDCH1HBG2A
name: meals
---

# Project

## Definition of Done

- prep check passes
- Cross-cutting: a change made in the app (create/edit/archive/heart/plan/request/tag) is visible without a manual reload, in the production build with the service worker active and under pnpm dev; no new console errors
- UI changes are checked at 375px and desktop width in dark and light theme; all user-visible text is German (informal du) via de.ts; no emojis; lucide icons only; tap targets at least 44px
- Any requirement that introduces caching or offline behaviour states its freshness contract (what may be stale, for how long) and has a test for it; risky cross-cutting areas (caching, auth, database, data flow) get a pre-mortem review before implementation
- Once e2e/golden-path.e2e.ts exists (service worker freshness issue), it stays green and every checker runs it; e2e files are named *.e2e.ts (Playwright runs nothing else) and the checker confirms the pnpm test:e2e output lists them
- Existing production data survives: every migration works while the previous release is still running; a column or table that release reads or writes is removed one release after its last use, an index may go at once
- A rule that binds later code is written into AGENTS.md in the same change, in one or two lines
- A criterion that names a change which must make a test fail is met only when the checker has made that change, seen the test fail and undone it
