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
