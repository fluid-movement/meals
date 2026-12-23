---
outcome: done
by: claude-code
at: 2026-12-22T20:49:14Z
evidence: a2bdd36
---

Checked `git diff aae1522..a2bdd36` in `/Users/andre/coding/web/meal-inspo-wt/RN9V4B0`; the full suite (check, lint, build, unit, e2e including `golden-path.e2e.ts`, exit 0) is cited from the orchestrator's run, and I ran `metadata.spec.ts` under 15 mutations plus throwaway probes against bundles of the new and the pre-change parser. All three earlier problems are fixed, and each has a spec case that fails without its fix.

The earlier probes, run again on `a2bdd36`:
- Combining marks, about 2 MB each in keywords, category, cuisine, name and title: at most 5 ms (was 9 s at 400 KB). A long name or title never reaches `normalizeName` in parsing, and the save path caps the name length in `meal-schema.ts`.
- Entities in script types (`&#x2B;`, `&#43;`, `&plus;`, fully encoded) and in meta names: same result as the old code.
- `<!--` or `<script>` in attribute values, `<style>`, `<textarea>` and `<iframe>`: same result as the old code.
- Hostile shapes at the full 2 MB: the slowest were many `<meta &>` tags (559 ms) and many `<script &>` tags (250 ms); all others took under 150 ms.
- All four fixtures give the same result as the old parser.

Coverage notes. The scan still loses a recipe the old code read in these broken-markup cases; I judge them too contrived to hold the issue:
- An unquoted value that ends in `="` or `='` (`<a href=/s?q=">`): `tagEnd` takes the quote as opening a quoted value. A browser does not, so this differs from "as in a browser".
- An end tag carrying an attribute that contains `<!--` (`</p x="<!--">`): end tags are not stepped over.
