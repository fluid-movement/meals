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
	meals: {
		title: 'Gerichte',
		subtitle: 'Alles, worauf ihr Appetit habt.',
		archiveTitle: 'Archiv',
		archiveSubtitle: 'Aufgehobene Gerichte: nicht weg, nur gut verstaut.',
		new: 'Neues Gericht',
		newShort: 'Neu',
		filterLabel: 'Nach Namen filtern',
		filterPlaceholder: 'Name suchen …',
		filterSubmit: 'Filtern',
		showArchive: 'Archiv',
		showActive: 'Zurück zu den Gerichten',
		emptyTitle: 'Noch keine Gerichte',
		emptyText: 'Leg euer erstes Lieblingsgericht an. Ein Name reicht schon!',
		emptyFilterTitle: 'Nichts gefunden',
		emptyFilterText: 'Kein Gericht passt zu „{query}“. Vielleicht anders geschrieben?',
		emptyArchiveTitle: 'Das Archiv ist leer',
		emptyArchiveText: 'Hier landen Gerichte, die gerade Pause machen.',
		archivedBadge: 'Archiviert',
		minutes: '{n} Min.',
		editTitle: 'Gericht bearbeiten',
		notFound: 'Dieses Gericht gibt es nicht (mehr).',
		created: 'Gericht gespeichert. Lecker!',
		updated: 'Änderungen gespeichert.',
		archived: 'Gericht archiviert.',
		restored: 'Gericht ist zurück!',
		archive: 'Archivieren',
		restore: 'Wiederherstellen',
		archiveConfirmTitle: 'Gericht archivieren?',
		archiveConfirmText:
			'Es verschwindet aus der Liste, der Suche und den Vorschlägen. Offene Wünsche dafür werden gelöscht. Du kannst es jederzeit wiederherstellen.',
		archivedNotice: 'Dieses Gericht ist archiviert und taucht in Listen und Vorschlägen nicht auf.',
		duplicateTitle: 'Gibt es schon!',
		duplicateText: 'Ein Gericht mit diesem Namen hast du schon:',
		duplicateArchived: '(archiviert)',
		duplicateRestore: 'Lieber das wiederherstellen',
		saveAnyway: 'Trotzdem speichern',
		fields: {
			name: 'Name',
			namePlaceholder: 'z. B. Omas Lasagne',
			moreDetails: 'Mehr Details (optional)',
			urls: 'Links',
			url: 'Link {n}',
			urlPlaceholder: 'https://…',
			addUrl: 'Link hinzufügen',
			removeUrl: 'Link entfernen',
			bookTitle: 'Kochbuch',
			bookTitlePlaceholder: 'z. B. Jamie kocht',
			bookPage: 'Seite',
			effort: 'Aufwand',
			effortNone: 'Egal',
			prepMinutes: 'Vorbereitung (Min.)',
			cookMinutes: 'Kochzeit (Min.)',
			servings: 'Portionen',
			image: 'Bild-Link',
			imageHint: 'Nur https-Links zu einem Bild.',
			notes: 'Notizen',
			notesPlaceholder: 'Tipps, Varianten, Einkaufshinweise …'
		},
		effort: {
			1: 'Easy peasy',
			2: 'Etwas Arbeit',
			3: 'Kochprojekt'
		},
		like: 'Gefällt uns',
		unlike: 'Gefällt uns nicht mehr',
		history: {
			title: 'Schon gegessen',
			empty: 'Noch nie gegessen.',
			lastBadge: 'zuletzt {when}',
			times: '{n}× gegessen'
		},
		detail: {
			book: '{title}, S. {page}',
			page: 'S. {page}',
			prep: '{n} Min. vorbereiten',
			cook: '{n} Min. kochen',
			servings: '{n} Portionen',
			notes: 'Notizen',
			source: 'Quelle'
		},
		errors: {
			nameRequired: 'Gib dem Gericht einen Namen.',
			url: 'Bitte einen gültigen Link mit http:// oder https:// eingeben.',
			image: 'Bitte einen gültigen https-Link zu einem Bild eingeben.',
			effort: 'Aufwand muss 1, 2 oder 3 sein.',
			number: 'Bitte eine ganze Zahl ab 0 eingeben.',
			form: 'Da stimmt noch etwas nicht. Schau mal bei den markierten Feldern.'
		}
	},
	tags: {
		title: 'Tags',
		subtitle: 'Ordnung in der Küche: umbenennen, sortieren, zusammenführen.',
		picker: {
			label: 'Tags',
			empty: 'Noch keine Tags gewählt.',
			available: 'Vorhandene Tags',
			newLabel: 'Neuer Tag',
			newPlaceholder: 'z. B. Nudeln',
			category: 'Kategorie (optional)',
			noCategory: 'Ohne Kategorie',
			add: 'Hinzufügen',
			remove: '{name} entfernen',
			uncategorized: 'Ohne Kategorie'
		},
		emptyTitle: 'Noch keine Tags',
		emptyText: 'Tags legst du direkt beim Bearbeiten eines Gerichts an.',
		mealCount: '{n} Gerichte',
		mealCountOne: '1 Gericht',
		aliases: 'Auch bekannt als: {names}',
		rename: 'Umbenennen',
		renameHint: 'Der alte Name bleibt als Alias erhalten, damit Importe ihn weiter finden.',
		name: 'Name',
		category: 'Kategorie',
		noCategory: 'Ohne Kategorie',
		merge: 'Zusammenführen',
		mergeTitle: 'Tags zusammenführen',
		mergeText: '„{source}“ geht in „{target}“ auf. Der alte Name bleibt als Alias erhalten.',
		mergeAffected: 'Betroffene Gerichte: {n}',
		mergeSurvivor: 'Dieser Tag bleibt bestehen',
		mergeSwap: 'Tauschen',
		deleteTitle: 'Tag löschen?',
		deleteText: '„{name}“ wird von {n} Gerichten entfernt. Die Gerichte selbst bleiben.',
		suggestionsTitle: 'Doppelt gemoppelt?',
		suggestionsText: 'Diese Tags sehen sich ähnlich. Vielleicht gehören sie zusammen:',
		categoriesTitle: 'Kategorien',
		categoriesText: 'z. B. Hauptzutat oder Küche.',
		newCategory: 'Neue Kategorie',
		newCategoryPlaceholder: 'z. B. Hauptzutat',
		createCategory: 'Kategorie anlegen',
		mergeCategoryInto: 'Zusammenführen mit …',
		deleteCategoryTitle: 'Kategorie löschen?',
		deleteCategoryText: 'Die Tags bleiben, verlieren aber ihre Kategorie.',
		saved: 'Gespeichert.',
		merged: 'Tags zusammengeführt.',
		deleted: 'Gelöscht.',
		errors: {
			blank: 'Gib einen Namen ein.',
			conflict: 'Diesen Namen gibt es schon. Führe die Tags stattdessen zusammen.',
			notFound: 'Das gibt es nicht (mehr).',
			generic: 'Das hat nicht geklappt.'
		}
	},
	plan: {
		title: 'Wochenplan',
		subtitle: 'Was kommt diese Woche auf den Tisch?',
		dayTitle: 'Tagesplan',
		slots: {
			breakfast: 'Frühstück',
			lunch: 'Mittagessen',
			dinner: 'Abendessen',
			snack: 'Snack'
		},
		slotEmoji: {
			breakfast: '🥐',
			lunch: '🥗',
			dinner: '🍝',
			snack: '🍪'
		},
		prevWeek: 'Vorherige Woche',
		nextWeek: 'Nächste Woche',
		thisWeek: 'Diese Woche',
		prevDay: 'Vorheriger Tag',
		nextDay: 'Nächster Tag',
		todayView: 'Heute',
		weekView: 'Zur Woche',
		weekOf: 'Woche vom {date}',
		today: 'Heute',
		dayEmpty: 'Noch nichts geplant.',
		addTo: 'Zu {slot} hinzufügen',
		showExtras: 'Frühstück & Snack',
		hideExtras: 'Weniger anzeigen',
		archivedMeal: 'archiviert',
		cooks: '{name} kocht',
		moveUp: 'Nach oben',
		moveDown: 'Nach unten',
		openItem: '{name} bearbeiten',
		picker: {
			title: '{slot} am {date}',
			description: 'Such dir ein Gericht aus oder leg schnell ein neues an.',
			searchLabel: 'Gericht suchen',
			searchPlaceholder: 'Wonach ist euch?',
			quickCreate: '„{name}“ neu anlegen',
			empty: 'Noch keine Gerichte da. Tipp oben einen Namen ein und leg los!',
			noMatch: 'Kein Gericht gefunden.',
			mealsHeading: 'Gerichte'
		},
		item: {
			note: 'Notiz',
			notePlaceholder: 'z. B. doppelte Portion, Reste für morgen …',
			cook: 'Wer kocht?',
			cookNone: 'Offen',
			save: 'Speichern',
			move: 'Verschieben',
			duplicate: 'Duplizieren',
			remove: 'Entfernen',
			showMeal: 'Zum Gericht'
		},
		assign: {
			date: 'Tag',
			otherDate: 'Anderer Tag',
			slot: 'Mahlzeit',
			moveTitle: 'Wohin verschieben?',
			duplicateTitle: 'Wohin kopieren?',
			moveSubmit: 'Verschieben',
			duplicateSubmit: 'Kopieren'
		},
		toast: {
			planned: 'Eingeplant. Mahlzeit!',
			created: 'Neues Gericht angelegt und eingeplant.',
			moved: 'Verschoben.',
			duplicated: 'Kopiert.',
			saved: 'Gespeichert.',
			removed: 'Entfernt.'
		},
		errors: {
			not_found: 'Diesen Eintrag gibt es nicht (mehr).',
			invalid_target: 'Bitte wähl einen gültigen Tag und eine Mahlzeit.',
			invalid_meal: 'Dieses Gericht kann nicht eingeplant werden.',
			invalid_cook: 'Diese Person gehört nicht zu eurem Haushalt.',
			nameRequired: 'Gib dem Gericht einen Namen.'
		}
	},
	requests: {
		title: 'Wünsche',
		subtitle: 'Worauf habt ihr gerade Lust? Wünscht es euch hier.',
		request: 'Wünschen',
		requested: 'Gewünscht!',
		alreadyRequested: 'schon gewünscht',
		notePlaceholder: 'Notiz (optional)',
		noteLabel: 'Notiz zum Wunsch',
		by: 'von {name}',
		byUnknown: 'von jemandem',
		on: 'am {date}',
		plannedOn: 'geplant am {day}',
		assign: 'Einplanen',
		assignTitle: 'Wann soll es das geben?',
		assigned: 'Eingeplant. Wunsch erfüllt!',
		remove: 'Wunsch entfernen',
		removed: 'Wunsch entfernt.',
		notFound: 'Diesen Wunsch gibt es nicht (mehr).',
		emptyTitle: 'Keine offenen Wünsche',
		emptyText: 'Wünsch dir ein Gericht aus der Liste, dann taucht es hier für euch beide auf.',
		toMeals: 'Zu den Gerichten',
		pickerHeading: 'Wünsche'
	},
	search: {
		title: 'Suche',
		subtitle: 'Finde genau das, worauf ihr Lust habt.',
		label: 'Gericht suchen',
		placeholder: 'Name oder Notiz …',
		tags: 'Tags',
		tagsHint: 'Tippen: dabei. Nochmal: nicht dabei. Nochmal: egal.',
		tagInclude: '{name}: dabei',
		tagExclude: '{name}: nicht dabei',
		tagNeutral: '{name}: egal',
		noTags: 'Noch keine Tags vorhanden.',
		maxMinutes: 'Höchstens so lange (Min.)',
		maxMinutesHint: 'Vorbereitung + Kochen. Gerichte ohne Zeitangabe fallen dann raus.',
		effort: 'Aufwand',
		effortUpTo: 'bis {label}',
		effortAny: 'Egal',
		liked: 'Nur Lieblinge',
		reset: 'Zurücksetzen',
		resultCount: '{n} Treffer',
		resultCountOne: '1 Treffer',
		limited: 'Es werden nur die ersten {n} Treffer gezeigt. Grenz die Suche weiter ein.',
		emptyTitle: 'Nichts gefunden',
		emptyText: 'Kein Gericht passt zu diesen Filtern. Lockere ein paar davon.',
		assignTitle: 'Wann soll es das geben?',
		assign: 'Einplanen',
		assigned: 'Eingeplant!'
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
