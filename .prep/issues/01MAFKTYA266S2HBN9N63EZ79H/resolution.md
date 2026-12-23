---
outcome: done
by: claude-code
at: 2026-12-23T00:16:23Z
evidence: db7d4e6
---

Checked the forms change again at `db7d4e6` in `/Users/andre/coding/web/meal-inspo-wt/A266S2H` (`git diff a2bdd36..db7d4e6`; new since my check of `6ad77d0`: the focus fix in `client.svelte.ts` and one tags spec). The focus problem is fixed and I found no harm from the fix. Mutations are undone, my database is dropped, my processes are stopped and `git status` is clean.

What I ran now:
- `client.svelte.spec.ts` and `tags-page.svelte.spec.ts` (6 passed), then three mutants with `vitest --run --project client`. The new spec "keeps the focus on the rename button when the new name moves its row" fails without the `focused.focus(...)` line.
- The "typed text" test of `e2e/foundation.e2e.ts` and the keyboard test of `e2e/plan.e2e.ts` as control runs, then three mutants, through `lockf`.
- Throwaway scripts on the built app (port 4911, own database, worker in control), with no console errors:
  - My case: renaming "Italienisch" to "Zzz" by keyboard ends with the focus on "Tag „Zzz“ umbenennen".
  - Tag and category renames at 1280px with data delays of 0 to 800 ms, each changing the order: the focus stayed on the rename button every time. Category renames at 375px touch did the same.
  - Focus moved during a held refresh, to the new-category field or to a button in the moving row: it stayed on what was chosen.
  - A text field left by tapping or clicking an empty area during a held refresh (after a save, and on a focus refresh), at both sizes: the focus stayed on `body`, so the field did not come back.

On the text field: it does not happen while waiting for the server, because the focused element is remembered only once the answer is in hand. What remains is the time between that and the new rows, 1 to 2 ms here. A tap landing there is practically impossible, and would at worst open the keyboard once more without losing text. I judge it does not matter.

Relied on from before, because that code is unchanged: the mutants for criteria 2, 4, 5, 6 and 7, the walkthrough of criterion 11 (375px and 1280px, light and dark), and the check under `pnpm dev`. The full suite I did not run; the orchestrator reports exit 0 on `db7d4e6`.

Notes carried over, none of which breaks the requirement:
- The login message can lie over "Vorschau" on import at 375px and over "Speichern" of the item sheet (both sizes). Tapping "Anmelden" closes it and saving then works.
- An undo toast held by a resting mouse still undoes correctly; I did not reproduce it.
- When a save and its refresh both get no connection, the page catches up at the next focus or navigation. The `online` trigger is planned for the saved-pages issue (proposal-r6 section 8, step 6).
- "Rückgängig" with an expired session shows the login message, and the undo offer is then gone; from reading the old code, this was already so.
- After archiving or removing an entry by keyboard the focus is on `body`, because the focused element no longer exists.
