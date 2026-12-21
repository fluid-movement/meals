# meal-inspo

Private meal inspiration PWA for two people (SvelteKit, Drizzle on better-sqlite3, Better Auth, Docker on Coolify). Users and the household are managed only through the CLI; there is no voting. Work is tracked with prep (`.prep/`); read `prep knowledge find <area>` before changing code and follow the recorded decisions.

## Language

- **All frontend-facing text is German** (UI labels, buttons, empty states, errors, toasts, validation messages, PWA manifest name/description, `<html lang="de">`, date and number formatting via `de-DE`). Use informal "du", never "Sie".
- Code, identifiers, comments, commit messages, docs and CLI output stay English.
- Put UI strings in one place (e.g. `src/lib/i18n/de.ts`) rather than scattering literals, so wording is easy to tweak. No English fallback text visible to users.

## Design

Fun and functional, colorful and a bit silly. Playful palette, rounded shapes, friendly microcopy and food emoji or illustrations are welcome, but tap targets stay large and layouts stay clear. Mobile-first (installed PWA on phones), desktop must work too. Build UI with shadcn-svelte (see `.agents/skills/shadcn-svelte`) and theme via the CSS variables in `src/routes/layout.css`.

## Security

- Never render user content with `{@html}`; the CSP (`vite.config.ts`, `kit.csp`) is a second layer, not a licence.
- Every route needs a session except the public list in `src/lib/server/route-guard.ts`; only the allowlisted `/api/auth` endpoints are reachable, and nothing in the app may create or change users.

## Testing

Keep the suite small and meaningful; test behavior that can break quietly, not markup.

- **Vitest, `server` project (the bulk):** pure logic and data modules (date maths, tag merge/normalize, import dedupe, suggestion scoring, history derivation, request/plan rules, metadata parsing and SSRF checks). Data modules take a `db` argument and run against a throwaway SQLite file created with `createDb(path)` and real migrations via a shared helper (`src/lib/server/test/db.ts`); never mock the database. Always include a household-scoping test for new queries. Inject `today` and the random source; never read the clock or `Math.random` inside tested logic.
- **Vitest, `client` project:** only components with real interaction logic (e.g. swipe cards, tag filter chips). Skip purely presentational components.
- **Playwright e2e (a handful, not per feature):** login and redirect guard, create a meal, plan it into a slot, heart a meal, import dry run. They run against the built app on a temp `DATA_DIR` (`playwright.config.ts`); `e2e/global-setup.ts` prepares the DB (schema only, plus whatever a flow must seed, e.g. the login user).
- Every issue that adds logic ships its tests in the same change. `pnpm check`, `pnpm lint` and `pnpm test:unit --run` must pass before an issue is marked ready for check.
