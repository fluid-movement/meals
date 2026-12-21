- 2026-12-21T09:32:05Z edited by claude-code: requirement

- 2026-12-21T10:19:44Z edited by claude-code: depends_on

- 2026-12-21T10:19:52Z edited by claude-code: requirement

- 2026-12-21T11:31:47Z claude-code: orchestrate: impl opus, check sonnet, direct mode B=ddb7b8ba198fbdd016978a7407e085314a36a9f9

- 2026-12-21T11:41:26Z claude-code: Implemented, ready for check: I implemented JSON import and export in the main checkout's working tree (not committed). There are two kinds of file: `meals` (the agent format) and `backup` (full). Both have a zod schema and a JSON Schema generated from it. Import runs as a dry run first, then applies everything in one transaction. It supports the merge modes skip, merge and overwrite, and a backup can be restored into a household with no meals. Downloads and the import UI are on the new Daten page at `/settings/data`. New files: `src/lib/import-export/schema.ts` (+ `schema.spec.ts`, `fixtures/{meals,invalid,backup}.json`), `src/lib/server/import.ts` (+ `import.spec.ts`), `src/lib/server/export.ts`, `src/routes/settings/data/{+page.svelte,export/+server.ts,import/+server.ts}`, `scripts/generate-import-schema.ts`, `static/meal-inspo.schema.json`. Changed files: `src/lib/i18n/de.ts` (new `data` section), `src/lib/components/app/nav-items.ts` (the Daten link now points to `/settings/data`), `Dockerfile` (`BODY_SIZE_LIMIT=6M`), `.env.example`, `package.json` (new `schema:generate` script). Checks: `pnpm check` (0 errors), `pnpm lint` (clean) and `pnpm build` all pass. `vitest --project server` on `import.spec.ts` and `schema.spec.ts` passes (21 tests); I did not run the full suite. I also ran a manual smoke test against the built server (`node build`, temp DB, `BODY_SIZE_LIMIT=6M`): - login, then GET of the page: 200 - dry run of the fixture: correct report - applying it: 2 created - backup download: correct headers - a 5.5 MB POST: 413 with the German "zu groß" message

- 2026-12-21T11:41:26Z claude-code: Problems: - The agent skill that ships the schema plus examples is named in the decision but not in this brief's requirement, so I did not build it. - The JSON Schema is in `static/`, but `/meal-inspo.schema.json` is not on the route guard's public-file list, so it is only served to signed-in users. That is enough for "published in the repo"; making it public is a separate choice.

- 2026-12-21T11:41:47Z claude-code: gate ccb8973422787df6396bdf1743f91e84d778288a covers ccb8973422787df6396bdf1743f91e84d778288a: 0 check+lint+unit

- 2026-12-21T11:42:12Z claude-code: Check failed: None. I did not run the Playwright e2e tests, because no criterion requires them. I did not review the UI page beyond the diff stat.
