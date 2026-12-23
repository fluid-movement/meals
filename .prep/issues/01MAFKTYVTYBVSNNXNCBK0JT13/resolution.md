---
outcome: done
by: claude-code
at: 2026-12-23T01:14:56Z
evidence: a994884
---

Confirmation check of `76ce35e` in `/Users/andre/coding/web/meal-inspo-wt/VTYBVSN` (left clean): the four behaviours that had no test now each have one, and offline pictures and the `/search` filters work with the saved pages. I found no defect; all criteria are met.

What changed since my earlier check of `9b1bf9e`: `git range-diff c3693c1..9b1bf9e 87ee28b..ddafe12` shows the rebased commit as equal, and `git diff ddafe12..76ce35e` touches only `client.svelte.spec.ts` and the new `pages.spec.ts`. For behaviour I rely on my evidence from `9b1bf9e` (mutations, two real builds behind a proxy, broken builds), and for the full suite on `76ce35e` on the orchestrator's run (exit 0). I did not repeat those on the new base.

New tests (`vitest --run src/lib/sw/pages.spec.ts src/lib/sw/client.svelte.spec.ts`, 20 pass; each mutation made in a copy):
- Older refresh allowed to apply late: "drops the late answer of an older refresh" fails.
- Every page refreshed on focus: six rows of `pages.spec.ts` fail. With only `/surprise` added, its row fails.
- Server error node accepted: "does not apply a data reply with a server error…" fails.
- `/meals/new` saved for offline use: its row fails.

The 16 rows of `pages.spec.ts` agree with the two page lists in the README and in section 4.2 of the plan.

Short check on a build of `76ce35e`, own database and port 5720:
- With the server stopped, `/meals` and `/requests` opened with the banner. Pictures showed while their host was reachable, and the placeholder showed when it was not, with no page errors.
- A tag tap on `/search` while typing kept the text, applied both filters and caused no full load.
- After a simulated new build (changed `x-sveltekit-version`), typing on in the focused field caused no load. A tag tap caused one full load, with the text and the tag kept in the address.

The Vitest database pair `mi_tpl_17e5d88a03` / `mi_test_17e5d88a03_db06f72061` I mentioned last time is still on the shared Postgres; I could not tell whose it is and left it.
