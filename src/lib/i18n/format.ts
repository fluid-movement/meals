// de-DE formatting. Dates are plain YYYY-MM-DD strings and are formatted in UTC so the
// zone of the viewer never shifts the calendar day.

const LOCALE = 'de-DE';

const dateFmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeZone: 'UTC' });
const longDateFmt = new Intl.DateTimeFormat(LOCALE, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC'
});
const numberFmt = new Intl.NumberFormat(LOCALE);

function parse(date: string): Date {
	return new Date(`${date}T00:00:00Z`);
}

export const formatDate = (date: string) => dateFmt.format(parse(date));
export const formatLongDate = (date: string) => longDateFmt.format(parse(date));
export const formatNumber = (n: number) => numberFmt.format(n);

const dayShortFmt = new Intl.DateTimeFormat(LOCALE, {
	weekday: 'short',
	day: 'numeric',
	month: 'numeric',
	timeZone: 'UTC'
});
const weekdayShortFmt = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', timeZone: 'UTC' });
const dayMonthFmt = new Intl.DateTimeFormat(LOCALE, {
	day: 'numeric',
	month: 'numeric',
	timeZone: 'UTC'
});

/** e.g. "Mo., 21.12." */
export const formatDayShort = (date: string) => dayShortFmt.format(parse(date));
/** e.g. "Mo." */
export const formatWeekdayShort = (date: string) => weekdayShortFmt.format(parse(date));
/** e.g. "21.12." */
export const formatDayMonth = (date: string) => dayMonthFmt.format(parse(date));

const timestampFmts = new Map<string, Intl.DateTimeFormat>();

/**
 * A date of an instant (e.g. "22.12.2026") in an explicit IANA zone, never the runtime's own, so
 * server rendering and hydration show the same day. Pass the app's `APP_TIMEZONE`.
 */
export function formatTimestamp(at: Date, timeZone: string): string {
	let fmt = timestampFmts.get(timeZone);
	if (!fmt) {
		fmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeZone });
		timestampFmts.set(timeZone, fmt);
	}
	return fmt.format(at);
}
