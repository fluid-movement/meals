- 2026-12-23T11:26:45Z claude-code: Implemented, ready for check: Meal notes are stored, edited and shown as the Tiptap document (`jsonb`); markdown is only read (meals file, clipboard). In the working tree of `/Users/andre/coding/web/meal-inspo`, not committed. Checks: `pnpm check`, `pnpm lint`, the touched specs, `e2e/auth.e2e.ts`, and one recipe in the built app at 375px (write, save, edit, meal page, too long). Not looked at: desktop width and dark theme (styles are unchanged).

- 2026-12-23T11:26:45Z claude-code: Problems: - JSON backups made before this change hold notes as text and are refused on restore. Not handled, as the format is free; make a new backup after the update.

- 2026-12-23T11:26:46Z claude-code: gate e965df7 covers e965df7: 0 check, lint, build ok; 702 unit, 26 e2e passed; core code read by the orchestrator; route result: opus, 1 round
