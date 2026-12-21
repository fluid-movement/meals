import { DEFAULT_TIMEZONE, TZ_COOKIE, isValidTimeZone, today } from '#lib/date.ts';

/**
 * Resolves the zone for a request: the client's tz cookie if valid, else the configured
 * fallback (first request only), else UTC. Invalid values are ignored, never trusted.
 */
export function resolveTimeZone(cookieValue: string | undefined, fallback?: string): string {
	if (isValidTimeZone(cookieValue)) return cookieValue;
	if (isValidTimeZone(fallback)) return fallback;
	return DEFAULT_TIMEZONE;
}

export function todayForRequest(
	cookieValue: string | undefined,
	fallback: string | undefined,
	now: Date = new Date()
): string {
	return today(resolveTimeZone(cookieValue, fallback), now);
}

export { TZ_COOKIE };
