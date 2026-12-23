---
outcome: done
by: claude-code
at: 2026-12-23T13:30:41Z
evidence: 8cca7e199f144f75cd283eeef019973784f9adb5
---

Checked `git diff 7520bfe6..8cca7e19` in `/Users/andre/coding/web/meal-inspo` over three rounds (`f693ea1`, `9a2697b`, now `8cca7e1`), each in a scratch copy with a production build and a throwaway database. The refresh that stole the focus no longer does, and no defect is left open.

At `8cca7e1`, by keyboard at 1280x800: after a category change, a window focus refresh (confirmed by its data request) leaves the focus in "Neue Kategorie", and leaves a scrolled page where it is with nothing focused. The focus lands on the moved tag's edit button with a fast refresh and with a 2.5 s one; going to the input before the slow refresh arrives keeps it there. It also lands correctly for two tags changed in a row, the same tag changed twice, and a rename without a category change. When the partner deleted the chosen category before the save, the save was refused with "Das gibt es nicht (mehr)", the dialog stayed open showing "Ohne Kategorie", and a second save put the tag there with its edit button focused (the one console error is that 404).

Commands: `git diff`, `pnpm build` and Playwright scripts in the scratch copy. No test suites run in this round: the orchestrator is running the full suite on `8cca7e1`, and I have not seen its result. I changed only this report and left nothing of mine running.

From the first round: with 80 tags at 375px everything is reachable, but the cloud is about 3.5 screens, so the new-tag field and "Speichern" are far down. Whether a phone keyboard covers the matches and "Anlegen in:" chips below the field could not be checked headless.
