// Pure date helpers shared by server and client. Stored dates are plain YYYY-MM-DD strings
// (no time, no zone); "today" is always injected, never read from the clock inside logic.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

export const TZ_COOKIE = 'tz';
export const DEFAULT_TIMEZONE = 'UTC';

/** True for a real IANA zone that this runtime knows. */
export function isValidTimeZone(tz: unknown): tz is string {
	if (typeof tz !== 'string' || tz.length === 0 || tz.length > 64) return false;
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: tz });
		return Intl.supportedValuesOf('timeZone').includes(tz) || tz === 'UTC';
	} catch {
		return false;
	}
}

/** The calendar date (YYYY-MM-DD) in the given zone at the given instant. */
export function today(tz: string, now: Date = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: tz,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(now);
}

function toUtcMs(date: string): number {
	const m = ISO_DATE.exec(date);
	if (!m) throw new Error(`Invalid date: ${date}`);
	return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fromUtcMs(ms: number): string {
	return new Date(ms).toISOString().slice(0, 10);
}

const FIRST_DATE = '1900-01-01';
const LAST_DATE = '2999-12-31';

/** A real calendar date as YYYY-MM-DD, from 1900-01-01 to 2999-12-31. */
export function isIsoDate(value: string): boolean {
	const m = ISO_DATE.exec(value);
	if (!m || value < FIRST_DATE || value > LAST_DATE) return false;
	return fromUtcMs(toUtcMs(value)) === value;
}

export function addDays(date: string, days: number): string {
	return fromUtcMs(toUtcMs(date) + days * DAY_MS);
}

/** Day of week with Monday = 0 … Sunday = 6. */
export function weekdayIndex(date: string): number {
	return (new Date(toUtcMs(date)).getUTCDay() + 6) % 7;
}

/** The Monday of the week containing `date`. */
export function weekStart(date: string): string {
	return addDays(date, -weekdayIndex(date));
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
	return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

/** German relative label of `date` as seen from `today`, e.g. "heute", "vor 3 Tagen". */
export function relativeLabel(date: string, todayDate: string): string {
	const diff = daysBetween(todayDate, date);
	if (diff === 0) return 'heute';
	if (diff === 1) return 'morgen';
	if (diff === 2) return 'übermorgen';
	if (diff === -1) return 'gestern';
	if (diff === -2) return 'vorgestern';
	if (diff > 2 && diff < 7) return WEEKDAYS[weekdayIndex(date)];
	const abs = Math.abs(diff);
	if (abs < 14) return diff > 0 ? `in ${abs} Tagen` : `vor ${abs} Tagen`;
	if (abs < 60) {
		const weeks = Math.round(abs / 7);
		const unit = weeks === 1 ? 'Woche' : 'Wochen';
		return diff > 0 ? `in ${weeks} ${unit}` : `vor ${weeks} ${unit}`;
	}
	const months = Math.round(abs / 30);
	const unit = months === 1 ? 'Monat' : 'Monaten';
	return diff > 0 ? `in ${months} ${unit}` : `vor ${months} ${unit}`;
}
