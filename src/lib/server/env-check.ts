export type StartupEnv = {
	BETTER_AUTH_SECRET?: string;
	ORIGIN?: string;
	DATA_DIR?: string;
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/** Returns the list of problems with the production environment (empty when valid). */
export function productionEnvProblems(env: StartupEnv): string[] {
	const problems: string[] = [];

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

	if (!env.DATA_DIR) {
		problems.push('DATA_DIR must be set to the persistent data directory (e.g. /data).');
	}

	return problems;
}

/** Throws one error listing every problem, so startup fails fast with a clear message. */
export function assertProductionEnv(env: StartupEnv): void {
	const problems = productionEnvProblems(env);
	if (problems.length > 0) {
		throw new Error(`Invalid environment:\n- ${problems.join('\n- ')}`);
	}
}
