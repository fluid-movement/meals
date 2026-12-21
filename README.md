# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
pnpm dlx sv@1.11.0 create --template minimal --types ts --add prettier eslint tailwindcss="plugins:none" drizzle="database:sqlite+sqlite:node-sqlite" better-auth="demo:password" ai-tools="ide:claude-code+delivery:plugin+optInSkills:none" vitest="usages:unit,component" playwright="demo:no" --install pnpm meal-inspo
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## Deployment and backups

See [docs/deploy.md](docs/deploy.md) for the Coolify checklist. Backups are done at infrastructure
level (Coolify's backup of the persistent `/data` volume), not by the app. `docker compose up --build`
runs the production image locally.

## Managing users

Users and the household are managed only through the CLI; there is no in-app path. The bundle is
available as `cli` inside the image:

```sh
docker exec -it <container> cli user create anna --name Anna   # prompts for the password
echo 'a long password' | docker exec -i <container> cli user create ben --password-stdin
docker exec <container> cli user list                          # username, display name, household
docker exec -it <container> cli user reset-password anna       # also deletes the user's sessions
docker exec <container> cli user delete anna --confirm
docker exec <container> cli user link ben --household <id>
```

- Users log in with their username and password. Usernames have 3-32 characters (letters, digits,
  `_`, `.`, `-`), are stored lowercase and must be unique; login ignores case. The display name
  (`--name`) is optional and defaults to the username.
- Passwords need at least 12 characters. The first user creates the household; while exactly one
  household exists, new users join it. Otherwise pass `--household <name|id>`.
- `delete` keeps all household data (planned items, history); references to the user become empty.
- `link` moves only the user to another household; their data stays with the old one, and their
  sessions are deleted.
- `BETTER_AUTH_SECRET` (user commands) comes from `.env` locally: `pnpm cli` and
  `node --env-file-if-exists=.env dist/cli.js` load it, and variables already set in the process
  environment win over `.env`. When deployed it comes from the container's environment variables;
  `.env` is never copied into the image (`.dockerignore`).
- The CLI never runs migrations and never creates the database: it exits with an error if
  `DATA_DIR/app.db` is missing or not migrated.

### Recovery when the app container will not start

Run the CLI one-off against the data volume:

```sh
docker run --rm -v <volume>:/data -e DATA_DIR=/data -e BETTER_AUTH_SECRET=... <image> cli user list
```

In development use `pnpm cli user list` (tsx) or
`pnpm build:cli && node --env-file-if-exists=.env dist/cli.js user list`.

### Local databases after the username change

Login now uses a username, and the migrations were regenerated from scratch (nothing was deployed
yet). A local `./data/app.db` created before that change no longer matches the migrations:
delete `./data` (or your `DATA_DIR`), start the app once with `pnpm dev` so it creates and migrates
a fresh DB, then create the users again with `pnpm cli user create <username>`.
