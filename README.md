# meal-inspo

A private meal inspiration PWA for a household of two. Collect the meals you like, plan what to eat
on which day, keep a list of wishes and let the app suggest something you haven't had in a while.
The UI is German (informal "du") with a playful, colorful design; it is built mobile-first to be
installed on phones, and works on desktop too.

## Features

- **Meals:** library with notes, effort, times, servings, cookbook reference and an image URL; tags
  grouped into categories; archive instead of delete. A recipe URL can prefill the form from the
  page's metadata.
- **Search:** text, include/exclude tags, max total time, effort and liked only.
- **Planner:** days with fixed slots (breakfast, lunch, dinner, snack); plan, move and copy items.
- **Requests ("Wünsche"):** a queue of meals one of you would like to eat soon.
- **History and likes:** what you ate is derived from the plan; meals can be hearted.
- **Suggestions / "Überrasch uns":** open requests first, then meals not eaten in a while.
- **Dashboard stats:** most eaten, variety, tag breakdown, forgotten favourites.
- **Import / export:** full JSON export, JSON import with a dry run and dedupe
  (schema in `static/meal-inspo.schema.json`).
- **PWA:** installable, visited plan, meal and request pages open read-only offline, and the
  Android share target turns a shared link into a prefilled new meal.

## Design decisions worth knowing

- **No voting in v1.** Two people decide together; requests and hearts are enough.
- **History is derived from the plan.** A planned item dated today or earlier counts as eaten;
  nothing is stored separately, so deleting a planned item corrects the history.
- **Household-scoped data.** Every data table carries `household_id` and every query filters by it.
- **No sign-up.** Users and the household are managed only through the CLI.
- **Images are external https URLs only.** The app never downloads or stores images.
- **PostgreSQL everywhere.** Local development, tests and production all use Postgres (compose
  locally, a Coolify database resource in production); the app container is stateless. Migrations
  run at startup under an advisory lock, so concurrent starts are safe.
- **German search folding in app code.** `normalizeName` folds ä->ae, ö->oe, ü->ue, ß->ss and strips
  other diacritics; stored `*_normalized` columns and every query use it. Name search matches
  substrings first, then typos via `pg_trgm` (`word_similarity >= 0.3`). Name-sorted lists order by
  the folded name, then id.
- **Backups happen at the infrastructure level** (Coolify scheduled database backups to S3), not
  in the app.

## Stack

SvelteKit with Svelte 5, Tailwind CSS 4, shadcn-svelte, Drizzle ORM on PostgreSQL 18 (`pg`), Better Auth
(username login), Node 24, adapter-node in Docker, deployed on Coolify.

## Local development

```sh
pnpm install
cp .env.example .env      # set BETTER_AUTH_SECRET, e.g. openssl rand -base64 32
pnpm db:up                # Postgres in docker compose on 127.0.0.1:54329
pnpm dev                  # the app on the host; applies migrations on startup
pnpm cli user create anna # prompts for the password; or pipe it with --password-stdin
```

| Script             | Purpose                                              |
| ------------------ | ---------------------------------------------------- |
| `pnpm check`       | svelte-check and the service worker type check       |
| `pnpm lint`        | prettier and eslint                                  |
| `pnpm format`      | prettier --write                                     |
| `pnpm test:unit`   | Vitest (add `--run` for a single run)                |
| `pnpm test:e2e`    | Playwright                                           |
| `pnpm test`        | unit tests once, then e2e                            |
| `pnpm db:up`       | start the compose Postgres (needed by dev and tests) |
| `pnpm db:down`     | stop it; data stays in the `pgdata` volume           |
| `pnpm db:reset`    | stop it, delete the volume, start it empty           |
| `pnpm db:generate` | generate a Drizzle migration after a schema change   |
| `pnpm cli`         | user-management CLI (loads `.env`)                   |
| `pnpm build:cli`   | bundle the CLI to `dist/cli.js`                      |

### Service worker and freshness

The service worker (`src/service-worker/`, rules in `src/lib/sw/`) runs only in the production
build; `pnpm dev` never registers it and removes one left over from an earlier session (deleting
its `data-*`/`static-*` caches and reloading the tab once).

Freshness contract: while the server is healthy, data and pages are always fresh. The cache answers
only when the network or the server fails, or when a page load is slow.

A **server failure** counts like a network error. It is any answer with status 500-599 (the app's
own 500, or a proxy's 502/503/504 during a redeploy) or a `__data.json` reply with an error node of
status 500 or higher (SvelteKit answers a failing `load` with status 200). A 4xx is an answer, not
a failure: a 404 is shown, and a 401 or a redirect to `/login` clears the data caches.

- `__data.json` requests of the cached pages (`/meals`, `/meals/[id]`, `/plan`, `/requests`) are
  network-first with no timeout and fall back to the cache on a network error or a server failure.
- Page loads of those pages are network-first with a ~3 s timeout. On a timeout, a network error or
  a server failure the cached page is shown; after a timeout, a late successful response still
  updates the cache and tells the page to reload its data. On a very slow connection a client
  navigation waits for the network (accepted trade-off).
- Without a cached copy, a page load that fails on the network or is answered with 502, 503 or 504
  gets the worker's German offline page, on every page. Any other answer, including the app's own
  500, is passed through unchanged.
- Whenever the open page shows a saved copy, a banner at the top says so; it goes away with the next
  successful network answer for that page.
- Refresh on focus is a separate rule from offline caching: when the window regains focus, the
  cached pages plus `/plan/[date]`, `/search`, `/tags` and `/stats` reload their data. These four
  are not available offline. Pages with forms (`/meals/new`, `/meals/[id]/edit`, `/settings/data`),
  `/login` and `/surprise` are never refreshed on focus.
- A focus refresh that fails leaves the open page exactly as it is and shows the banner; the next
  focus tries again (there is no retry timer).
- A refresh (after a change or on focus) applies only good data from the app. When the session has
  expired, the page and everything typed stay, and a message offers the login in a new tab.
- Partial data replies (`x-sveltekit-invalidated` with a `0`) and replies with an error node are
  never stored as the page's entry.
- The worker passes POST requests through; it never caches or retries them.
- Logout clears the data caches, and no response that started before the clear is written back.

A cached page that always fails with 500 (a bug, not an outage) keeps showing its old copy with the
banner instead of an error page. The server log has the error.

A stale worker from an old build or an earlier dev session can still answer requests: a hard
reload does not bypass it. Check DevTools > Application > Service Workers, click Unregister, then
clear Cache Storage (Application > Cache Storage, or "Clear site data") and reload.

## Managing users

There is no in-app user management. Locally use `pnpm cli`; in the container the CLI is `cli`:

```sh
docker exec -it <container> cli user create anna --name Anna   # prompts for the password
echo 'a long password' | docker exec -i <container> cli user create ben --password-stdin
docker exec <container> cli user list
docker exec -it <container> cli user reset-password anna       # also deletes the user's sessions
docker exec <container> cli user delete anna --confirm
docker exec <container> cli user link ben --household <id>
```

- Usernames have 3-32 characters (letters, digits, `_`, `.`, `-`), are stored lowercase, and login
  ignores case. Passwords need at least 12 characters.
- The first user creates the household; while exactly one household exists, new users join it.
- The CLI needs `DATABASE_URL` and `BETTER_AUTH_SECRET` (from `.env` locally, from the container
  environment when deployed). It never runs migrations or creates the database, and fails with a
  clear message if the database is unreachable or not migrated yet.

## Testing

`pnpm db:up` must be running for `pnpm test:unit` (server project) and `pnpm test:e2e`. Both use
the Postgres server in `TEST_DATABASE_URL` (default: the compose database). The compose `db` service runs with
`fsync`, `synchronous_commit` and `full_page_writes` off (local dev and tests only), so creating and
dropping test databases stays fast; production uses Coolify's normal settings.

- **Vitest `server` project:** logic and data modules against real Postgres, never mocked. A global
  setup migrates one template database per run; each spec file calls `useTestDb()`
  (`src/lib/server/test/db.ts`), which clones it (`CREATE DATABASE ... TEMPLATE`), empties the tables
  before each test and drops the clone afterwards. Without Postgres the project fails fast with
  "Run `pnpm db:up`".
- **Vitest `client` project:** only components with real interaction logic (`*.svelte.spec.ts`);
  needs no database (`pnpm test:unit --run --project client`).
- **Playwright e2e:** a handful of flows. The global setup recreates its own database
  (`mi_e2e_<hash of the checkout path>`), migrates it and seeds the shared fixture in
  `e2e/fixture.ts` (login user, 12 meals, tags, a request, a planned item); specs reference the
  fixture instead of hard-coding data.
- **Golden path gate:** `e2e/golden-path.e2e.ts` runs the real user flow (login, create, edit,
  heart, plan, request, import dry run, logout) on the production build with the service worker
  active, and asserts every change shows within 1 s without a reload. Every change keeps it green.
- **Naming:** e2e files must be named `*.e2e.ts`; Playwright's `testMatch` is
  `**/*.e2e.{ts,js}`, so any other name never runs.

**CI (none yet):** run Postgres as a service container (e.g. GitHub Actions `services: postgres:`
with image `postgres:18.7`, `POSTGRES_USER/PASSWORD/DB=meal_inspo`, port `54329:5432` and a
`pg_isready` health check), or set `TEST_DATABASE_URL` to wherever it listens; the user needs
`CREATEDB`. Then run `pnpm test`.

## Deployment

See [docs/deploy.md](docs/deploy.md) for the Coolify checklist, restore steps and post-setup checks.
To run the production image locally:

```sh
BETTER_AUTH_SECRET=$(openssl rand -base64 32) docker compose --profile app up --build
docker compose exec app cli user create anna --name Anna   # http://localhost:3300
```

## Project layout

```
src/routes/            pages: meals, search, plan, requests, surprise, stats, tags, settings/data
src/lib/server/        data modules (household-scoped queries), auth, DB (Postgres) and migrations
src/lib/components/    UI, shadcn-svelte components in ui/
src/lib/i18n/de.ts     all German UI strings
src/service-worker/    offline caching (rules in src/lib/sw)
src/cli/               user-management CLI
drizzle/               SQL migrations
e2e/                   Playwright tests
skills/meal-import/    agent skill for producing import JSON
docs/deploy.md         deployment checklist
```

Issues and design decisions are tracked with prep in `.prep/`.
