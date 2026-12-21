export type StartupEnv = {
	DATABASE_URL?: string;
	BETTER_AUTH_SECRET?: string;
	ORIGIN?: string;
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/** The DATABASE_URL problem, if any (checked in dev too: the app cannot run without it). */
export function databaseUrlProblem(value: string | undefined): string | undefined {
	if (!value) return 'DATABASE_URL must be set to a postgres:// connection URL.';
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return 'DATABASE_URL must be a postgres:// connection URL.';
	}
	if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
		return `DATABASE_URL must use the postgres:// scheme (got ${url.protocol}//).`;
	}
	return undefined;
}

/** Returns the list of problems with the production environment (empty when valid). */
export function productionEnvProblems(env: StartupEnv): string[] {
	const problems: string[] = [];

	const database = databaseUrlProblem(env.DATABASE_URL);
	if (database) problems.push(database);

	if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
		problems.push('BETTER_AUTH_SECRET must be at least 32 characters long.');
	}

	let origin: URL | undefined;
	try {
		origin = env.ORIGIN ? new URL(env.ORIGIN) : undefined;
	} catch {
		origin = undefined;
	}
	if (!origin) {
		problems.push('ORIGIN must be set to the absolute app URL, e.g. https://meals.example.com.');
	} else if (origin.protocol !== 'https:' && !LOCAL_HOSTS.has(origin.hostname)) {
		problems.push(`ORIGIN must use https (got ${env.ORIGIN}); only localhost may use http.`);
	} else if (origin.protocol !== 'https:' && origin.protocol !== 'http:') {
		problems.push(`ORIGIN must be an http(s) URL (got ${env.ORIGIN}).`);
	}

	return problems;
}

function assertNoProblems(problems: string[]): void {
	if (problems.length > 0) {
		throw new Error(`Invalid environment:\n- ${problems.join('\n- ')}`);
	}
}

/** Throws one error listing every problem, so startup fails fast with a clear message. */
export function assertProductionEnv(env: StartupEnv): void {
	assertNoProblems(productionEnvProblems(env));
}

/** Dev only needs a database. */
export function assertDevEnv(env: StartupEnv): void {
	const database = databaseUrlProblem(env.DATABASE_URL);
	assertNoProblems(database ? [database] : []);
}
