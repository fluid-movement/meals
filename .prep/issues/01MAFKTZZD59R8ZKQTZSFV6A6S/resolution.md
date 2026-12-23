---
outcome: done
by: claude-code
at: 2026-12-23T07:52:23Z
evidence: afecf42
---

Re-checked `git diff 031df25..afecf42` (whole change `a994884..afecf42`) in `/Users/andre/coding/web/meal-inspo-wt/ZD59R8Z`: both earlier findings are fixed and all 8 criteria are met. I ran targeted specs and mutations, the fold comparison, throwaway browser scripts on a production build from a scratchpad copy and an own database (dropped, server stopped); the worktree is clean. Full suites were not rerun; the orchestrator's exit-0 run on `afecf42` (check, lint, build, 689 unit, 25 e2e including golden path and `e2e/search.e2e.ts`) is cited.

- `normalizeName` still returns what it did at `a994884`: 3,736,192 strings compared, no difference.
- Notes: `Spaetzle`, `spatzle`, `Spätzle`, capitals and decomposed input find composed, decomposed and all-caps "Spätzle", also in the archive; `möhren`/`moehren`/`mohren`, `grün`/`gruen`/`grun`, `soße`/`sosse` and `strasse`/`straße`/`STRAẞE` find their notes; `öl` and `Öl` do not find "Vollkorn".
- Cleanup note: one hand-written address still holds back a new build while untouched: a line break inside the search text (`/meals?q=a%0Ab`). The input drops the break ("ab"), so the field differs from the parsed text and only the banner shows. The app cannot write such an address, and any typing or navigation ends it. All other odd addresses tried let the new build load: leading, trailing and only spaces, empty values, `maxMinutes` as `030`, `abc`, `0`, `30.0`, `1e3` or repeated, repeated `q`, unknown parameters, NUL, `+` and `%2B`, tab, a 3000-character text, junk `effort`, `liked` and tag ids.
