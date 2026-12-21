import { join } from 'node:path';
import { defineConfig } from 'drizzle-kit';

// DATA_DIR holds everything persistent; the DB file is DATA_DIR/app.db (./data locally).
const dataDir = process.env.DATA_DIR || './data';

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'sqlite',
	dbCredentials: { url: join(dataDir, 'app.db') },
	verbose: true,
	strict: true
});
