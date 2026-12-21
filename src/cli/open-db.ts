import { createDb, type AppDb } from '../lib/server/db/index';
import { connectClient, describeDatabaseUrl, isMigrated } from '../lib/server/db/migrate';
import { CliError } from './commands';

/** Opens the migrated database at DATABASE_URL; never creates or migrates it. */
export async function openExistingDb(url: string | undefined): Promise<AppDb> {
	if (!url) {
		throw new CliError(
			'DATABASE_URL is not set. Set it in the environment: locally in .env (loaded by `pnpm cli`), when deployed in the container environment variables.'
		);
	}
	let client;
	try {
		client = await connectClient(url);
	} catch (error) {
		throw new CliError((error as Error).message);
	}
	try {
		if (!(await isMigrated(client))) {
			throw new CliError(
				`Database ${describeDatabaseUrl(url)} is not migrated. Start the app once so it applies migrations; the CLI never runs them.`
			);
		}
	} finally {
		await client.end();
	}
	return createDb(url, { max: 2 });
}
