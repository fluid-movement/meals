// All user-facing text lives here (German, informal "du"). Later issues add their own sections.

export const de = {
	app: {
		name: 'Meal Inspo',
		tagline: 'Was gibt es heute zu essen?',
		description: 'Essensideen für uns zwei: sammeln, planen, genießen.'
	},
	nav: {
		plan: 'Plan',
		meals: 'Gerichte',
		search: 'Suche',
		wishes: 'Wünsche',
		more: 'Mehr',
		main: 'Hauptnavigation',
		moreMenu: 'Mehr-Menü',
		stats: 'Statistik',
		surprise: 'Überrasch uns',
		tags: 'Tags',
		data: 'Daten',
		logout: 'Abmelden'
	},
	common: {
		save: 'Speichern',
		cancel: 'Abbrechen',
		delete: 'Löschen',
		edit: 'Bearbeiten',
		add: 'Hinzufügen',
		back: 'Zurück',
		close: 'Schließen',
		retry: 'Nochmal versuchen',
		loading: 'Lädt …'
	},
	home: {
		title: 'Hallo, Hunger!',
		intro: 'Hier landet bald euer Wochenplan. Bis dahin: Gerichte sammeln und Appetit holen.',
		cta: 'Zu den Gerichten'
	},
	login: {
		title: 'Schön, dass du da bist!',
		subtitle: 'Melde dich an und hol dir Appetit.',
		email: 'E-Mail',
		password: 'Passwort',
		submit: 'Anmelden',
		submitting: 'Einen Moment …',
		missing: 'Bitte gib E-Mail und Passwort ein.',
		invalid: 'E-Mail oder Passwort stimmt nicht. Probier es nochmal.',
		tooMany: 'Zu viele Versuche. Gönn dir kurz einen Snack und versuch es in einer Minute nochmal.',
		failed: 'Anmelden hat gerade nicht geklappt. Probier es gleich nochmal.'
	},
	empty: {
		title: 'Hier ist noch nichts',
		text: 'Der Teller ist leer. Zeit für ein bisschen Inspiration!'
	},
	errors: {
		generic: 'Huch, da ist etwas schiefgelaufen.',
		notFound: 'Diese Seite ist wohl schon aufgegessen.',
		network: 'Keine Verbindung. Probier es gleich nochmal.'
	}
} as const;

/** Looks up a dotted path ("nav.plan") and replaces {name} placeholders. */
export function t(path: string, params: Record<string, string | number> = {}): string {
	let value: unknown = de;
	for (const part of path.split('.')) {
		value = (value as Record<string, unknown> | undefined)?.[part];
	}
	if (typeof value !== 'string') throw new Error(`Missing string: ${path}`);
	return value.replace(/\{(\w+)\}/g, (_: string, key: string) => String(params[key] ?? `{${key}}`));
}
