// All user-facing text lives here (German, informal "du"). Later issues add their own sections.

export const de = {
	app: {
		name: 'Meal Inspo',
		description: 'Essensideen für uns zwei: sammeln, planen, genießen.'
	},
	nav: {
		plan: 'Plan',
		meals: 'Gerichte',
		wishes: 'Wünsche',
		more: 'Mehr',
		main: 'Hauptnavigation',
		moreMenu: 'Mehr-Menü',
		stats: 'Statistik',
		surprise: 'Überrasch uns',
		tags: 'Tags',
		sources: 'Quellen',
		data: 'Daten',
		logout: 'Abmelden',
		theme: 'Darstellung',
		themeLight: 'Hell',
		themeDark: 'Dunkel',
		themeSystem: 'System'
	},
	common: {
		save: 'Speichern',
		cancel: 'Abbrechen',
		delete: 'Löschen',
		edit: 'Bearbeiten',
		back: 'Zurück',
		close: 'Schließen',
		undo: 'Rückgängig',
		restored: 'Ist wieder da.',
		retry: 'Nochmal versuchen'
	},
	login: {
		title: 'Schön, dass du da bist!',
		subtitle: 'Melde dich an und hol dir Appetit.',
		username: 'Benutzername',
		password: 'Passwort',
		submit: 'Anmelden',
		submitting: 'Einen Moment …',
		missing: 'Bitte gib Benutzername und Passwort ein.',
		invalid: 'Benutzername oder Passwort stimmt nicht. Probier es nochmal.',
		tooMany: 'Zu viele Versuche. Gönn dir kurz einen Snack und versuch es in einer Minute nochmal.',
		expired: 'Deine Anmeldung ist abgelaufen.',
		failed: 'Anmelden hat gerade nicht geklappt. Probier es gleich nochmal.'
	},
	meals: {
		title: 'Gerichte',
		subtitle: 'Alles, worauf du Appetit hast.',
		archiveTitle: 'Archiv',
		archiveSubtitle: 'Aufgehobene Gerichte: nicht weg, nur gut verstaut.',
		new: 'Neues Gericht',
		newShort: 'Neu',
		emptyTitle: 'Noch keine Gerichte',
		emptyText: 'Leg dein erstes Lieblingsgericht an. Ein Name reicht schon!',
		emptyArchiveTitle: 'Das Archiv ist leer',
		emptyArchiveText: 'Hier landen Gerichte, die gerade Pause machen.',
		archivedBadge: 'Archiviert',
		editTitle: 'Gericht bearbeiten',
		notFound: 'Dieses Gericht gibt es nicht (mehr).',
		created: 'Gericht gespeichert. Lecker!',
		updated: 'Änderungen gespeichert.',
		archived: 'Gericht archiviert.',
		restored: 'Gericht ist zurück!',
		archive: 'Archivieren',
		restore: 'Wiederherstellen',
		archiveConfirmTitle: '„{name}“ archivieren?',
		archiveConfirmText:
			'Es verschwindet aus der Liste und den Vorschlägen. Offene Wünsche dafür werden gelöscht. Du kannst es jederzeit wiederherstellen.',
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
			book: 'Kochbuch',
			bookNone: 'Kein Kochbuch',
			booksEmpty: 'Du hast noch keine Kochbücher.',
			booksAdd: 'Unter Quellen anlegen',
			bookPage: 'Seite',
			effort: 'Aufwand',
			effortNone: 'Egal',
			notes: 'Notizen',
			notesPlaceholder: 'Tipps, Varianten, Einkaufshinweise …',
			notesFormat: 'Notizen formatieren',
			notesFormats: {
				heading: 'Überschrift',
				subheading: 'Zwischenüberschrift',
				bold: 'Fett',
				italic: 'Kursiv',
				bulletList: 'Liste mit Punkten',
				orderedList: 'Nummerierte Liste',
				link: 'Link'
			},
			notesLink: 'Adresse des Links',
			notesLinkSet: 'Link übernehmen',
			prefillLoading: 'Ich schau mir den Link mal an …',
			prefillDone: 'Infos vom Link übernommen. Schau kurz drüber!',
			prefillFailed: 'Zum Link hab ich nichts gefunden. Du kannst trotzdem speichern.'
		},
		effort: {
			1: 'Kinderleicht',
			2: 'Etwas Arbeit',
			3: 'Kochprojekt'
		},
		effortLevel: 'Aufwand {n} von 3',
		like: '{name} gefällt mir',
		rowActions: 'Weitere Aktionen für {name}',
		history: {
			title: 'Schon gegessen',
			empty: 'Noch nie gegessen.',
			lastBadge: 'zuletzt {when}',
			times: '{n}× gegessen'
		},
		detail: {
			book: '{title}, S. {page}',
			page: 'S. {page}',
			notes: 'Notizen',
			source: 'Quelle'
		},
		errors: {
			nameRequired: 'Gib dem Gericht einen Namen.',
			url: 'Bitte einen gültigen Link mit http:// oder https:// eingeben.',
			bookGone: 'Dieses Kochbuch gibt es nicht mehr. Wähl ein anderes oder keins.',
			effort: 'Aufwand muss 1, 2 oder 3 sein.',
			notes: 'Die Notizen enthalten etwas, das hier nicht geht.',
			tooLong: '{field}: höchstens {max} Zeichen.',
			tooManyUrls: 'Höchstens {max} Links pro Gericht.',
			nul: '{field}: enthält ein ungültiges Zeichen.',
			form: 'Da stimmt noch etwas nicht. Schau mal bei den markierten Feldern.'
		}
	},
	tags: {
		title: 'Tags',
		subtitle: 'Ordnung in der Küche: umbenennen, sortieren, zusammenführen.',
		picker: {
			label: 'Tags',
			empty: 'Noch keine Tags. Tipp unten deinen ersten ein.',
			newLabel: 'Neuer Tag',
			newPlaceholder: 'z. B. Nudeln',
			noCategory: 'Ohne Kategorie',
			matches: 'Passende Tags',
			createIn: 'Anlegen in:',
			create: 'Anlegen',
			uncategorized: 'Ohne Kategorie',
			suggested: 'Vorschläge vom Link',
			suggestedHint: 'Tipp an, was passt. Nichts wird automatisch angelegt.',
			accept: '{name} übernehmen',
			dismiss: 'Vorschläge ausblenden'
		},
		emptyTitle: 'Noch keine Tags',
		emptyText: 'Tags legst du direkt beim Bearbeiten eines Gerichts an.',
		mealCount: '{n} Gerichte',
		mealCountOne: '1 Gericht',
		archivedCount: '{n} im Archiv',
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
		deleteTextOne: '„{name}“ wird von 1 Gericht entfernt. Das Gericht selbst bleibt.',
		renameLabel: 'Tag „{name}“ umbenennen',
		mergeLabel: 'Tag „{name}“ zusammenführen',
		deleteLabel: 'Tag „{name}“ löschen',
		renameCategoryLabel: 'Kategorie „{name}“ umbenennen',
		deleteCategoryLabel: 'Kategorie „{name}“ löschen',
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
			notFound: 'Das gibt es nicht (mehr).'
		}
	},
	sources: {
		title: 'Quellen',
		subtitle: 'Woher deine Gerichte kommen.',
		booksTitle: 'Kochbücher',
		booksEmpty: 'Noch keine Kochbücher. Trag dein erstes ein!',
		websitesTitle: 'Websites',
		websitesEmpty: 'Noch keine Websites. Sie kommen von allein, sobald ein Gericht einen Link hat.',
		mealCount: '{n} Gerichte',
		mealCountOne: '1 Gericht',
		newBook: 'Neues Kochbuch',
		createBook: 'Kochbuch anlegen',
		bookTitle: 'Titel',
		bookTitlePlaceholder: 'z. B. Jamie kocht',
		bookAuthor: 'Autor/in',
		bookAuthorLabel: 'Autor/in (optional)',
		editTitle: 'Kochbuch bearbeiten',
		editLabel: 'Kochbuch „{name}“ bearbeiten',
		deleteLabel: 'Kochbuch „{name}“ löschen',
		deleteTitle: 'Kochbuch löschen?',
		deleteText:
			'„{name}“ steht bei {n} Gerichten. Die Gerichte bleiben, verlieren aber Kochbuch und Seite.',
		deleteTextOne:
			'„{name}“ steht bei 1 Gericht. Das Gericht bleibt, verliert aber Kochbuch und Seite.',
		deleteTextNone: '„{name}“ steht bei keinem Gericht.',
		deleteArchived: 'Davon im Archiv: {n}.',
		bookEmptyTitle: 'Noch nichts daraus gekocht',
		bookEmptyText: 'Wähl dieses Kochbuch bei einem Gericht aus, dann taucht es hier auf.',
		websiteEmptyTitle: 'Gerade kein Gericht von hier',
		websiteEmptyText:
			'Füg einem Gericht einen Link zu dieser Website hinzu, dann taucht es hier auf.',
		saved: 'Gespeichert.',
		deleted: 'Gelöscht.',
		errors: {
			blank: 'Gib einen Titel ein.',
			conflict: 'Dieses Kochbuch gibt es schon.',
			notFound: 'Dieses Kochbuch gibt es nicht (mehr).',
			websiteNotFound: 'Diese Website gibt es nicht (mehr).'
		}
	},
	plan: {
		title: 'Essensplan',
		dayTitle: 'Tagesplan',
		slots: {
			breakfast: 'Frühstück',
			lunch: 'Mittagessen',
			dinner: 'Abendessen',
			snack: 'Snack'
		},
		nextWeek: 'Nächste Woche',
		weekFrom: 'Woche ab {date}',
		moreDays: 'Weitere {n} Tage',
		plannedLater: '{n} später geplant',
		prevDay: 'Vorheriger Tag',
		nextDay: 'Nächster Tag',
		todayView: 'Heute',
		planView: 'Zum Plan',
		today: 'Heute',
		tomorrow: 'Morgen',
		yesterday: 'Gestern',
		dayEmpty: 'Noch nichts geplant.',
		addTo: 'Zu {slot} hinzufügen',
		showExtras: 'Frühstück & Snack',
		archivedMeal: 'archiviert',
		cooks: '{name} kocht',
		moveUp: 'Nach oben',
		moveDown: 'Nach unten',
		openItem: '{name} bearbeiten',
		picker: {
			title: '{slot} am {date}',
			description: 'Such dir ein Gericht aus oder leg schnell ein neues an.',
			searchLabel: 'Gericht suchen',
			searchPlaceholder: 'Wonach ist dir?',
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
			showMeal: 'Zum Gericht',
			order: 'Reihenfolge'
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
			removed: '„{name}“ entfernt.'
		},
		errors: {
			not_found: 'Diesen Eintrag gibt es nicht (mehr).',
			invalid_target: 'Bitte wähl einen gültigen Tag und eine Mahlzeit.',
			invalid_meal: 'Dieses Gericht kann nicht eingeplant werden.',
			invalid_cook: 'Diese Person gehört nicht zu deinem Haushalt.'
		}
	},
	requests: {
		title: 'Wünsche',
		subtitle: 'Worauf hast du gerade Lust? Wünsch es dir hier.',
		request: 'Wünschen',
		requested: 'Gewünscht!',
		alreadyRequested: 'schon gewünscht',
		noteNotSaved: 'Schon gewünscht. Deine Notiz wurde nicht gespeichert.',
		notePlaceholder: 'Notiz (optional)',
		noteLabel: 'Notiz zum Wunsch',
		by: 'von {name}',
		byUnknown: 'von jemandem',
		plannedOn: 'geplant am {day}',
		assign: 'Einplanen',
		assignTitle: 'Wann soll es das geben?',
		assigned: 'Eingeplant. Wunsch erfüllt!',
		remove: 'Wunsch entfernen',
		removed: 'Wunsch für „{name}“ entfernt.',
		notFound: 'Diesen Wunsch gibt es nicht (mehr).',
		emptyTitle: 'Keine offenen Wünsche',
		emptyText:
			'Wünsch dir ein Gericht aus der Liste, dann taucht es hier auf, auch auf dem anderen Handy.',
		toMeals: 'Zu den Gerichten',
		pickerHeading: 'Wünsche'
	},
	suggest: {
		stripHeading: 'Wiederentdecken',
		emptyTitle: 'Gerade nichts zu entdecken',
		emptyText:
			'Im Moment haben wir keinen Vorschlag für dich. Neue Gerichte bringen neue Ideen: Leg eins an oder importiere eine Sammlung.',
		create: 'Gericht anlegen',
		import: 'Importieren',
		surpriseTitle: 'Überrasch uns',
		surpriseSubtitle: 'Wir würfeln etwas, das du länger nicht hattest.',
		surpriseNone: 'Mit diesen Filtern fällt uns nichts ein. Lockere ein paar davon.',
		pick: 'Überrasch uns!',
		reroll: 'Nochmal würfeln',
		accept: 'Das nehmen wir',
		acceptTitle: 'Wann soll es das geben?',
		accepted: 'Eingeplant!',
		reset: 'Filter zurücksetzen',
		liked: 'Nur Lieblinge',
		tags: 'Tags',
		effort: 'Aufwand (höchstens)'
	},
	stats: {
		title: 'Statistik',
		subtitle: 'Was hast du eigentlich so gegessen?',
		times: '{count}×',
		mostEatenTitle: 'Deine Dauerbrenner',
		mostEatenAll: 'Insgesamt',
		mostEaten30: 'Letzte 30 Tage',
		mostEatenEmpty: 'Noch nichts gegessen. Plane ein Gericht, dann taucht es hier auf.',
		tagsTitle: 'Was kommt auf den Tisch?',
		tagsHint: 'Gegessene Gerichte der letzten 90 Tage, nach Tags.',
		tagsOther: 'Ohne Kategorie',
		tagsEmpty:
			'In den letzten 90 Tagen gab es nichts mit Tags. Vergib Tags, dann siehst du hier die Verteilung.',
		varietyTitle: 'Abwechslung',
		variety30: 'Letzte 30 Tage',
		variety90: 'Letzte 90 Tage',
		varietyDetail: '{distinct} verschiedene Gerichte bei {total} Mahlzeiten',
		varietyEmpty: 'Noch keine Mahlzeiten in diesem Zeitraum.',
		forgottenTitle: 'Vergessene Lieblinge',
		forgottenHint: 'Lieblinge, die du seit 90 Tagen oder länger nicht hattest.',
		forgottenNever: 'noch nie gegessen',
		forgottenLast: 'zuletzt {when}',
		forgottenEmpty:
			'Keine vergessenen Lieblinge. Entweder isst du sie alle regelmäßig, oder es gibt noch keine.',
		libraryTitle: 'Deine Sammlung',
		libraryActive: 'Gerichte',
		libraryNever: 'noch nie gegessen',
		libraryLiked: 'Lieblinge',
		libraryEmpty: 'Noch keine Gerichte. Leg das erste an!',
		libraryCta: 'Gericht anlegen'
	},
	search: {
		label: 'Gericht suchen',
		placeholder: 'Name oder Notiz …',
		filters: 'Filter',
		activeFilters: '{n} aktiv',
		tags: 'Tags',
		tagsHint: 'Tippen: dabei. Nochmal: nicht dabei. Nochmal: egal.',
		tagInclude: '{name}: dabei',
		tagExclude: '{name}: nicht dabei',
		tagNeutral: '{name}: egal',
		tagFilters: 'Gewählte Tag-Filter',
		removeInclude: 'Tag „{name}“ aus dem Filter nehmen',
		removeExclude: 'Ausgeschlossenen Tag „{name}“ aus dem Filter nehmen',
		effort: 'Aufwand (höchstens)',
		effortAny: 'Egal',
		liked: 'Nur Lieblinge',
		archived: 'Nur Archiv',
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
	data: {
		title: 'Daten',
		subtitle: 'Gerichte sichern, umziehen und massenweise reinholen.',
		exportTitle: 'Exportieren',
		exportText: 'Lade deine Daten als JSON-Datei herunter.',
		exportMeals: 'Gerichte-Liste',
		exportMealsHint: 'Aktive Gerichte mit Tags. Ideal zum Bearbeiten oder für Helferlein.',
		exportBackup: 'Komplettes Backup',
		exportBackupHint:
			'Gerichte, Archiv, Herzen, Kochbücher, Tags, Wünsche und Plan. Wer kocht und wer sich etwas gewünscht hat, ist nicht dabei.',
		importTitle: 'Importieren',
		importText:
			'Wähl eine JSON-Datei aus. Du siehst erst eine Vorschau, gespeichert wird erst nach deinem OK.',
		file: 'Datei',
		chooseFile: 'Datei auswählen',
		noFileChosen: 'Keine Datei ausgewählt',
		mode: 'Wenn es ein Gericht schon gibt …',
		modes: {
			skip: 'Überspringen',
			merge: 'Ergänzen (Lücken füllen, Tags und Links dazu)',
			overwrite: 'Überschreiben'
		},
		preview: 'Vorschau',
		confirm: 'Jetzt importieren',
		reset: 'Andere Datei',
		backupNotice:
			'Das ist ein komplettes Backup. Es wird nur in einen Haushalt ohne Gerichte eingespielt.',
		backupCounts:
			'{books} Kochbücher, {categories} Kategorien, {tags} Tags, {aliases} Aliase, {requests} Wünsche, {planned} Plan-Einträge',
		summary: '{new} neu · {duplicate} schon da · {conflict} mit Abweichungen',
		newTags: 'Neue Tags: {names}',
		newBooks: 'Neue Kochbücher: {names}',
		status: {
			new: 'Neu',
			duplicate: 'Schon da',
			conflict: 'Weicht ab'
		},
		action: {
			create: 'wird angelegt',
			skip: 'wird übersprungen',
			merge: 'wird ergänzt',
			overwrite: 'wird überschrieben'
		},
		matchFile: 'doppelt in der Datei (wie Zeile {n})',
		matchExisting: 'passt zu „{name}“',
		matchLink: 'heißt anders, hat aber denselben Link wie „{name}“',
		archived: 'im Archiv',
		sections: {
			meals: 'Gericht',
			books: 'Kochbuch',
			categories: 'Kategorie',
			tags: 'Tag',
			requests: 'Wunsch',
			planned_items: 'Plan-Eintrag'
		},
		errorsTitle: 'Das passt noch nicht',
		errorsText:
			'Wegen dieser Fehler wird nichts importiert. Korrigier die Datei und wähl sie dann neu aus.',
		overwriteHint: 'Achtung: Vorhandene Gerichte werden überschrieben.',
		overwriteTitle: 'Gerichte überschreiben?',
		overwriteText:
			'Gerichte, die es schon gibt, bekommen Name, Aufwand, Kochbuch, Notizen, Links und Tags aus der Datei. Deine bisherigen Angaben gehen dabei verloren. Herzen, Archiv und Plan bleiben. Das kannst du nicht rückgängig machen.',
		overwriteConfirm: 'Überschreiben',
		restoreTitle: 'Backup einspielen?',
		restoreText:
			'Gerichte, Archiv, Herzen, Kochbücher, Tags, Wünsche und Plan werden aus der Datei übernommen. Tags und Kochbücher, die es schon gibt, bekommen Kategorie und Autor/in aus dem Backup. Das kannst du nicht rückgängig machen.',
		restoreConfirm: 'Einspielen',
		done: 'Import fertig: {created} neu, {updated} aktualisiert, {skipped} übersprungen.',
		restored: 'Backup eingespielt. Willkommen zurück!',
		errors: {
			noFile: 'Bitte wähl zuerst eine Datei aus.',
			unreadable:
				'Die Datei lässt sich nicht mehr lesen, vielleicht wurde sie geändert. Wähl sie bitte nochmal aus.',
			tooLarge: 'Die Datei ist zu groß (höchstens 5 MB).',
			invalidJson: 'Das ist keine gültige JSON-Datei.',
			wrongFormat: 'Das ist keine Meal-Inspo-Datei (format muss „meal-inspo“ sein).',
			version: 'Diese Dateiversion wird nicht unterstützt (erwartet: 1).',
			kind: 'Unbekannte Dateiart (kind muss „meals“ oder „backup“ sein).',
			structure: 'Der Aufbau der Datei stimmt nicht: „{field}“ fehlt oder ist keine Liste.',
			tooManyMeals: 'Zu viele Gerichte in der Datei (höchstens {max}).',
			tooManyTags: 'Zu viele Tags (höchstens {max}).',
			nameTooLong: 'Tag- und Kategorienamen dürfen höchstens {max} Zeichen haben.',
			notEmpty:
				'Ein komplettes Backup kann nur in einen Haushalt ohne Gerichte eingespielt werden. Hier gibt es schon Gerichte.',
			invalidValue: '„{path}“ ist ungültig.',
			invalidRow: 'Der Eintrag ist kein JSON-Objekt mit Feldern in geschweiften Klammern.',
			unstorable:
				'Ein Wert in der Datei lässt sich nicht speichern, zum Beispiel weil er zu lang ist. Es wurde nichts gespeichert.',
			duplicateId: 'Die ID „{id}“ kommt mehrfach vor.',
			unknownRef: '„{path}“ verweist auf „{id}“, das es in der Datei nicht gibt.',
			duplicateRequest: 'Für dieses Gericht gibt es schon einen Wunsch in der Datei.',
			duplicateExternalId: 'Die external_id „{id}“ kommt mehrfach vor.',
			mode: 'Unbekannter Import-Modus.',
			generic: 'Der Import hat nicht geklappt. Es wurde nichts gespeichert.'
		}
	},
	offline: {
		title: 'Gerade keine Verbindung',
		text: 'Diese Seite hat der Kühlschrank gerade nicht vorrätig. Sobald du wieder Netz hast, geht es weiter.',
		hint: 'Schon besucht und offline lesbar:',
		retry: 'Nochmal versuchen',
		/** Banner over a saved page, after a failed refresh, and while a new build of the app waits. */
		stale: 'Vielleicht nicht mehr ganz frisch: Du siehst den zuletzt geladenen Stand.'
	},
	toasts: {
		region: 'Benachrichtigungen'
	},
	empty: {
		title: 'Hier ist noch nichts',
		text: 'Der Teller ist leer. Zeit für ein bisschen Inspiration!'
	},
	errors: {
		generic: 'Huch, da ist etwas schiefgelaufen.',
		noteTooLong: 'Die Notiz darf höchstens {max} Zeichen haben.',
		notFound: 'Diese Seite ist wohl schon aufgegessen.',
		network: 'Keine Verbindung. Probier es gleich nochmal.',
		lost: 'Keine Antwort vom Server. Vielleicht ist es trotzdem gespeichert: Schau kurz nach, bevor du es nochmal versuchst.',
		server: 'Auf dem Server ist etwas schiefgelaufen. Probier es gleich nochmal.'
	},
	errorPage: {
		// The 404 heading is errors.notFound.
		notFoundText: 'Hier gibt es nichts zu holen. Schau lieber in den Wochenplan.',
		serverTitle: 'In der Küche brennt was an.',
		serverText: 'Das liegt an uns, nicht an dir. Probier es gleich nochmal.',
		otherTitle: 'Das hat nicht geklappt.',
		otherText: 'Diese Anfrage konnten wir nicht servieren. Vom Plan aus geht es weiter.',
		toPlan: 'Zum Plan'
	}
} as const;

/** Every dotted path that leads to a string. */
type Paths<T> = {
	[K in keyof T & (string | number)]: T[K] extends string ? `${K}` : `${K}.${Paths<T[K]>}`;
}[keyof T & (string | number)];

export type TextPath = Paths<typeof de>;

/** Looks up a dotted path ("nav.plan") and replaces {name} placeholders. */
export function t(path: TextPath, params: Record<string, string | number> = {}): string {
	let value: unknown = de;
	for (const part of path.split('.')) {
		value = (value as Record<string, unknown> | undefined)?.[part];
	}
	if (typeof value !== 'string') throw new Error(`Missing string: ${path}`);
	return value.replace(/\{(\w+)\}/g, (_: string, key: string) => String(params[key] ?? `{${key}}`));
}
