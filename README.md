# meal-inspo

A private meal inspiration PWA for a household of two. Collect the meals you like, plan what to eat
on which day, keep a list of wishes and let the app suggest something you haven't had in a while.
The UI is German (informal "du") with a playful, colorful design; it is built mobile-first to be
installed on phones, and works on desktop too.

## Features

- **Meals:** library with notes (a recipe with headings, lists, bold, italic and links), effort
  and a cookbook with page; tags grouped into categories; archive instead of delete. A recipe URL can
  prefill the name and suggest tags from the page's metadata.
- **Search:** on the meals page: text, include/exclude tags, effort and liked only.
- **Tags:** the meal form shows all tags to tap, and one field finds or creates one; the tags page
  opens a tag's meals in the library. Rename, merge and delete; the old name of a renamed or merged
  tag is kept as an alias. Look-alikes are offered for merging.
- **Sources ("Quellen"):** the cookbooks with title and author, the websites
  recognised from the links, and the meals saved from each.
- **Planner:** starts today and grows forward; days with fixed slots (breakfast, lunch, dinner, snack); plan, move and copy items; past days open from the day page.
- **Requests ("Wünsche"):** a queue of meals one of you would like to eat soon.
- **History and likes:** what you ate is derived from the plan; meals can be hearted.
- **Suggestions / "Überrasch uns":** draws from meals not eaten in a while; open requests only when
  there is no such meal. The planner's meal picker lists requests first.
- **Dashboard stats:** most eaten, variety, tag breakdown, forgotten favourites.
- **Import / export:** JSON export of the meals or a full backup (only the backup
  keeps the formatting of notes), JSON import with a dry run and
  dedupe (schema in `static/meal-inspo.schema.json`); a backup restores into a household without meals.
- **PWA:** installable, visited plan, meal and request pages open read-only offline, and the
  Android share target turns a shared link into a prefilled new meal.

## Design decisions worth knowing

- **No voting in v1.** Two people decide together; requests and hearts are enough.
- **History is derived from the plan.** A planned item dated today or earlier counts as eaten;
  nothing is stored separately, so deleting a planned item corrects the history.
- **Household-scoped data.** Every data table carries `household_id` and every query of the app
  filters by it.
- **No sign-up.** Users and the household are managed only through the CLI.
- **No meal pictures.** The app neither stores nor shows any.
- **PostgreSQL everywhere.** Local development, tests and production all use Postgres (compose
  locally, a Coolify database resource in production); the app container is stateless. Migrations
  run at startup under an advisory lock, so concurrent starts are safe.
- **German search folding in app code.** `normalizeName` folds ä->ae, ö->oe, ü->ue, ß->ss and strips
  other diacritics; the stored folded name columns and every name lookup use it. Search
  matches substrings of names and notes first, then names with typos (from 4 letters, `pg_trgm`
  `word_similarity >= 0.3`). Name-sorted lists order by the folded name, then id.
- **Scheduled backups are the infrastructure's job** (Coolify database backups to S3); the app only
  has the manual full export and its restore.

## Stack

SvelteKit with Svelte 5, Tailwind CSS 4, shadcn-svelte, Drizzle ORM on PostgreSQL 18 (`pg`), Better Auth
(username login), Tiptap (notes editor), Node 24, adapter-node in Docker, deployed on Coolify.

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

The service worker (`src/service-worker/index.ts`) runs only in the production build; `pnpm dev`
never registers it and removes one left over from a production build, with its caches. The app's side
is `src/lib/sw/client.svelte.ts`, the page lists are in `src/lib/sw/pages.ts`. App and worker exchange
no messages.

**Contract:** while the server is healthy, data and pages are always fresh. A saved page is shown only
when a page load gets no answer, a server failure (status 500 or above, or a proxy's 404), or takes
over 3 s. A banner then says so, until the next good answer.

- **Which pages open offline:** `/plan`, `/meals` without a filter, `/meals/[id]`, `/sources/books/[id]`,
  `/sources/websites/[id]` and `/requests`, once
  opened in any way; the 50 opened last are kept. A filtered `/meals` falls back to the saved
  `/meals`. Every other page gets the German offline page. A tap while offline is a full page load.
- **How a page is saved:** as a whole, in the cache `data-pages`. After the data of such a page has
  arrived (a tap, a change, a refresh) the app asks for the page once more, and the worker saves the
  answer, so the copy shows what the app showed last. Data requests are never cached.
- **Refresh:** after a change, on focus, on reconnect, when a saved page opens, and when an undo toast
  ends. It asks for the page's data and applies exactly that answer, only if it is good data of the
  page's own build. Otherwise the page stays as it is and shows the banner (ended session and new
  build: below); there is no retry timer. On focus only the pages above (`/meals` with any filter),
  `/plan/[date]`, `/tags`, `/sources` and `/stats` refresh; the meal forms, `/surprise`, `/settings/data` and
  `/login` do not.
- **An ended session**, found by a save or a refresh, leaves the page and everything typed in place;
  a message offers the login in a new tab. The two meal forms instead go to the login on saving and
  bring the input back afterwards.
- **A new build:** the page loads in full by itself, but not while something is typed, a save is
  running or an undo is on offer; the banner shows meanwhile. A tap loads in full at once, except in a
  live search with typed text.
- **Build files** stay in `static-<build>` as long as a saved page names that build (`data-build` in
  `src/app.html`), so saved pages survive a deploy. "Older" compares build versions, so keep
  SvelteKit's default version, a timestamp.
- **Saved pages are deleted** when the login page has answered, and after a logout. Nothing else
  deletes them all: until the login page was opened, an expired session leaves them readable on the
  device.

A page that always fails with 500 (a bug, not an outage) keeps showing its old copy with the banner.
The server log has the error.

A stale worker from an old build or an earlier dev session can still answer requests: a hard
reload does not remove it. Check DevTools > Application > Service Workers, click Unregister, then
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
  setup migrates one template database per run; a spec file that needs a migrated database calls
  `useTestDb()` (`src/lib/server/test/db.ts`), which clones it (`CREATE DATABASE ... TEMPLATE`) and empties the
  tables before each test. The clones are dropped at the end of the run. Without Postgres the project
  fails fast with "Run `pnpm db:up`".
- **Vitest `client` project:** components with real interaction logic and browser-only modules
  (`*.svelte.spec.ts`); needs no database (`pnpm test:unit --run --project client`).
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
src/routes/            pages: plan, meals (with search), requests, surprise, stats, tags, settings/data
src/lib/server/        data modules (household-scoped queries), auth, DB (Postgres) and migrations
src/lib/components/    UI, shadcn-svelte components in ui/
src/lib/i18n/de.ts     German UI strings (src/error.html and the manifest have their own)
src/service-worker/    offline copies of visited pages (app side in src/lib/sw)
src/cli/               user-management CLI
drizzle/               SQL migrations
e2e/                   Playwright tests
skills/meal-import/    agent skill for producing import JSON
docs/deploy.md         deployment checklist
```

Issues and design decisions are tracked with prep in `.prep/`.
