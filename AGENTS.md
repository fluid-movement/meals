# meal-inspo

Private meal inspiration PWA for two people (SvelteKit, Drizzle on PostgreSQL, Better Auth, Docker on Coolify; local Postgres via docker compose). Users and the household are managed only through the CLI; there is no voting. Work is tracked with prep (`.prep/`); read `prep knowledge find <area>` before changing code and follow the recorded decisions.

## Language

- **All frontend-facing text is German** (UI labels, buttons, empty states, errors, toasts, validation messages, PWA manifest name/description, `<html lang="de">`, date and number formatting via `de-DE`). Use informal "du", never "Sie".
- Code, identifiers, comments, commit messages, docs and CLI output stay English.
- Put UI strings in one place (e.g. `src/lib/i18n/de.ts`) rather than scattering literals, so wording is easy to tweak. No English fallback text visible to users.

## Design

Fun and functional, colorful and a bit silly. Playful palette, rounded shapes and friendly microcopy; no emojis in the UI; icons are lucide (`@lucide/svelte`, one icon per concept via `src/lib/components/app/icons.ts`); illustrations are fine. Tap targets stay large and layouts stay clear. Mobile-first (installed PWA on phones), desktop must work too. Filters are always `FilterPanel` (`src/lib/components/app/`). Build UI with shadcn-svelte (see `.agents/skills/shadcn-svelte`) and theme via the CSS variables in `src/routes/layout.css`.

Touch size (`size="touch"`) and `press` are the `Button` default; do not repeat them.

## Security

- Never render user content with `{@html}`; the CSP (`vite.config.ts`, `kit.csp`) is a second layer, not a licence.
- Every route needs a session except the public list in `src/lib/server/route-guard.ts`; no `/api/auth` endpoint is reachable over HTTP, and nothing in the app may create or change users.
- Fetched pages (`src/lib/server/metadata.ts`): check addresses after URL parsing with `isAllowedAddress`, on every redirect too. Page text can be hostile: give the HTML parser only single tags or text without tags (it is quadratic in nesting depth), and limit the length before `normalizeName` (quadratic in combining marks).

## Notes

- Notes are stored as the editor's document (Tiptap JSON). `src/lib/notes.ts` has its formats and reads it for the form, search, import and backup; a new format goes there, into the toolbar and into `notes-view.svelte` in one change.
- Markdown is only read (`notesFromMarkdown`: meals file, clipboard), never written.
- The meal page must not import `notes.ts` or Tiptap (types are fine): it draws the document with `notes-view.svelte`.

## Migrations

- The app is in development and its data is ephemeral: until the user says otherwise, a migration may drop or rebuild anything, without backfill or a staged removal.
- A migration that is older than the newest applied one stops the start: generate it again after merging, with a newer date.

## Data

- Every write to household data goes through `householdWrite` (`src/lib/server/db/write.ts`): one transaction under the household's lock, with no other application lock and no row lock. Data functions take `ReadDb`.
- One submit is one transaction, and a result with `ok: false` leaves nothing behind.
- There is one query builder for lists of meals: `listMeals` in `src/lib/server/search.ts` (library, archive, planner picker, suggestions).
- Cookbooks are found by title only through `src/lib/server/books.ts`; a meal stores `book_id`, only files carry `book_title`.
- Links are written only by `insertUrls` (`src/lib/server/meals.ts`), which sets their website (`hostOf`); nothing else creates a website.
- The import writes meals and tags through the same functions as the forms; its dry run is the real run, rolled back. Two meals are the same by import ID or name (`findSameName`, active before archived), never by link.

## Forms

- Every form uses `submitForm` (`src/lib/submit-form.ts`): it confirms first, then refreshes. The heart calls `settle` itself. Never call SvelteKit's `update()`; only the login page and the two meal forms keep their own handler.
- Actions answer an expected failure with `fail` and either `error` (one sentence, becomes a toast) or `errors` (by field name, only for wrong input in a named field), never with `error()`.
- Read form fields with `formText` / `formTexts` (`src/lib/server/form.ts`). Limits for typed text live in `src/lib/meal-schema.ts` and are checked in the action, not in data functions; undo accepts what was stored.
- Never disable a button only because a save is running: it would lose the focus, and `aria-busy` already drops a second submit.
- A form in a sheet or dialog is created when it opens, with a snapshot of its entity, and holds its own error; refreshed data never reseeds it.

## Testing

Keep the suite small and meaningful; test behavior that can break quietly, not markup.

**Prerequisite:** `pnpm db:up` (the compose Postgres on 127.0.0.1:54329) must be running for `pnpm test:unit` and `pnpm test:e2e`; implementers and checkers start it first. `TEST_DATABASE_URL` overrides the server.

- **Vitest, `server` project (the bulk):** pure logic and data modules (date maths, tag merge/normalize, import dedupe, suggestion scoring, history derivation, request/plan rules, metadata parsing and SSRF checks). Data modules take a `db` argument (the db or a transaction), are async, and run against real Postgres: call `useTestDb()` (`src/lib/server/test/db.ts`) at the top of the spec; it clones the run's migrated template database per test file and empties the tables before each test. Never mock the database. Always include a household-scoping test for new queries. Inject `today` and the random source; never read the clock or `Math.random` inside tested logic. Name-sorted queries order by the folded `*_normalized` column, then `id`; every query whose order matters has an `id` tie-breaker.
- **Vitest, `client` project:** only components with real interaction logic (e.g. swipe cards, tag filter chips). Skip purely presentational components. It needs no database.
- **Playwright e2e (a handful, not per feature):** login and redirect guard, create a meal, plan it into a slot, heart a meal, import dry run, plus reactivity regressions. They run against the built app (`playwright.config.ts`, a project web server started after global setup). `e2e/global-setup.ts` recreates its own database, migrates it and seeds the shared fixture from `e2e/fixture.ts`; specs use the fixture's names and ids instead of hard-coding data.
- **Golden path gate:** `e2e/golden-path.e2e.ts` (real user flow on the production build with the service worker active, every change visible within 1 s, no reloads) is the standing gate: every issue keeps it green and every checker runs `pnpm test:e2e` including it. E2e files must be named `*.e2e.ts` (Playwright `testMatch` is `**/*.e2e.{ts,js}`; any other name never runs); checkers confirm the `pnpm test:e2e` output lists them.
- **Service worker:** follow the freshness contract in the README (online, data and pages are always fresh; a saved page is only the fallback for no answer, a server failure or a page load over 3 s, with a visible banner). The worker never runs under `pnpm dev`. The two page lists live in `src/lib/sw/pages.ts`; the app and the worker exchange no messages; a page is saved only when the app asks for it after the data.
- **e2e budget:** committed Playwright tests stay a handful of flows and reactivity regressions. Layout measurements (sizes, overflow, tap targets) are checked by checkers with throwaway scripts, not committed as tests.
- Every issue that adds logic ships its tests in the same change. `pnpm check`, `pnpm lint` and `pnpm test:unit --run` must pass before an issue is marked ready for check.
