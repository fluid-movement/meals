---
outcome: done
by: claude-code
at: 2026-12-23T00:30:19Z
evidence: b1f7f15
---

Checked `b1f7f15` in `/Users/andre/coding/web/meal-inspo-wt/JRBAZW4`: the new diff `216f5dd..b1f7f15`, a build and a browser pass at 375px and 1280px in light and dark on an own database (dropped afterwards; worktree clean), and the plan board spec with and without the fix. The browser bubble reported last time is fixed; for check, lint, build, unit and e2e on `b1f7f15` I rely on the orchestrator's run.

The fix, checked now:
- An edited planned note still over 20,000 characters shows "Die Notiz darf höchstens 20000 Zeichen haben."; the sheet stays open with the edited text, and the stored note and cook are unchanged. After shortening, note and cook save.
- Login: an empty name, password or both gives "Bitte gib Benutzername und Passwort ein.", and a normal login works. `autocomplete` (`username`, `current-password`) and `autocapitalize="none"` are as before; the diff only adds `novalidate`.
- "sends an edited note that is stored over the limit" passes (6 of 6 in `plan-board.svelte.spec.ts`) and fails with `novalidate` removed from `item-form.svelte` (1 failed, 5 passed; restored).
- I found no other form that can show a browser bubble. `request-button.svelte` starts empty and `maxlength` stops input; the meal picker's limited field is outside any form; `/surprise`'s number filter is in no form; `0` plus Enter in `/search`'s filter fired no `invalid` event; with an empty date the assign sheet's submit is disabled and Enter fired none. The meal and tag forms are `novalidate`.

Carried over from the check of `216f5dd` (that code is unchanged):
- The over-long name and note refusals are German and readable at both widths and themes, and I found no way for newly typed text to skip the limits or `formText`.
- CRLF does not break the requirement: the wish note is single-line. A planned or meal note with line breaks close to 20,000 can be refused with a message, and nothing is cut.
- A stored planned note over 20,000 can be moved, duplicated, reordered, removed and undone; saving it, also for a cook change only, is refused until it is shortened.
- For the import issue: renaming or merging away a stored over-long tag name keeps it as an alias, and `backupTagSchema.aliases` still limits aliases to 100, so shortening the tag does not make the backup importable (read from the code, not run).
- Cleanup: `src/routes/api/metadata/+server.ts:20` has its own URL length 2048 (older than this change, only guards the link preview).
