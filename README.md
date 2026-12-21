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
- **One SQLite file on one volume** (`DATA_DIR/app.db`, WAL mode). Migrations run at startup; an
  existing DB is snapshotted to `DATA_DIR/backups/pre-migrate-*.db` before pending migrations. The
  app refuses to start on a missing `app.db` (a missing volume mount) unless `ALLOW_EMPTY_DB=1`.
- **Backups happen at the infrastructure level** (Coolify volume backup of `/data`), not in the app.

## Stack

SvelteKit with Svelte 5, Tailwind CSS 4, shadcn-svelte, Drizzle ORM on better-sqlite3, Better Auth
(username login), Node 24, adapter-node in Docker, deployed on Coolify.

## Local development

```sh
pnpm install
cp .env.example .env      # set BETTER_AUTH_SECRET, e.g. openssl rand -base64 32
pnpm dev                  # creates and migrates ./data/app.db on first run
pnpm cli user create anna # prompts for the password; or pipe it with --password-stdin
```

| Script             | Purpose                                            |
| ------------------ | -------------------------------------------------- |
| `pnpm check`       | svelte-check and the service worker type check     |
| `pnpm lint`        | prettier and eslint                                |
| `pnpm format`      | prettier --write                                   |
| `pnpm test:unit`   | Vitest (add `--run` for a single run)              |
| `pnpm test:e2e`    | Playwright                                         |
| `pnpm test`        | unit tests once, then e2e                          |
| `pnpm db:generate` | generate a Drizzle migration after a schema change |
| `pnpm cli`         | user-management CLI (loads `.env`)                 |
| `pnpm build:cli`   | bundle the CLI to `dist/cli.js`                    |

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
- The CLI needs `BETTER_AUTH_SECRET` (from `.env` locally, from the container environment when
  deployed). It never runs migrations or creates the database.

## Testing

- **Vitest `server` project:** logic and data modules against a throwaway SQLite file created with
  `createDb(path)` and the real migrations (`src/lib/server/test/db.ts`); the database is never mocked.
- **Vitest `client` project:** only components with real interaction logic (`*.svelte.spec.ts`).
- **Playwright e2e:** a handful of flows against a seeded temp DB (`e2e/`).

## Deployment

See [docs/deploy.md](docs/deploy.md) for the Coolify checklist, restore steps and post-setup checks.
To run the production image locally:

```sh
BETTER_AUTH_SECRET=$(openssl rand -base64 32) ALLOW_EMPTY_DB=1 docker compose up --build
docker compose exec app cli user create anna --name Anna
```

## Project layout

```
src/routes/            pages: meals, search, plan, requests, surprise, stats, tags, settings/data
src/lib/server/        data modules (household-scoped queries), auth, DB and migrations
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
