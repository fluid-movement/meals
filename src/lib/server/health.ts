export const HEALTH_TIMEOUT_MS = 3000;

/** True if `ping` resolves in time; a hung database counts as unavailable. */
export async function isHealthy(
	ping: () => Promise<unknown>,
	timeoutMs = HEALTH_TIMEOUT_MS
): Promise<boolean> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<false>((resolve) => {
		timer = setTimeout(resolve, timeoutMs, false);
	});
	try {
		return await Promise.race([ping().then(() => true), timeout]);
	} catch {
		return false;
	} finally {
		clearTimeout(timer);
	}
}
