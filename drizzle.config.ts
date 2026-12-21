import { defineConfig } from 'drizzle-kit';

// `pnpm db:generate` needs no database; `db:push`, `db:migrate` and `db:studio` use DATABASE_URL
// (the compose database by default, see .env.example).
export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: process.env.DATABASE_URL || 'postgres://meal_inspo:meal_inspo@127.0.0.1:54329/meal_inspo'
	},
	verbose: true,
	strict: true
});
