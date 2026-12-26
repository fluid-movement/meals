// The shared e2e fixture, seeded by e2e/global-setup.ts into a fresh database. Specs reference
// these names instead of hard-coding their own data. Plain data only: safe to import anywhere.

export const FIXTURE_HOUSEHOLD = 'E2E household';

export const FIXTURE_CATEGORY = 'Küche';

/** Tags; `category: true` puts the tag into FIXTURE_CATEGORY. */
export const FIXTURE_TAGS = [
	{ name: 'Vegetarisch', category: false },
	{ name: 'Italienisch', category: true },
	{ name: 'Schnell', category: false }
] as const;

export type FixtureTag = (typeof FIXTURE_TAGS)[number]['name'];

export type FixtureMeal = {
	name: string;
	tags: FixtureTag[];
	effort?: 1 | 2 | 3;
	liked?: boolean;
};

/** 12 meals: exactly two contain "Suppe", several have umlauts. */
export const FIXTURE_MEALS: FixtureMeal[] = [
	{ name: 'Linsensuppe', tags: ['Vegetarisch'], effort: 1 },
	{ name: 'Tomatensuppe', tags: ['Vegetarisch', 'Schnell'], effort: 1 },
	{ name: 'Käsespätzle', tags: ['Vegetarisch'], effort: 2 },
	{ name: 'Spaghetti Bolognese', tags: ['Italienisch'], effort: 2 },
	{ name: 'Pizza Margherita', tags: ['Italienisch', 'Vegetarisch'], effort: 3, liked: true },
	{ name: 'Risotto mit Pilzen', tags: ['Italienisch', 'Vegetarisch'], effort: 2 },
	{ name: 'Hähnchencurry', tags: ['Schnell'], effort: 2 },
	{ name: 'Gemüsepfanne', tags: ['Vegetarisch', 'Schnell'], effort: 1 },
	{ name: 'Ofenkartoffeln', tags: ['Vegetarisch'], effort: 1 },
	{ name: 'Rindergulasch', tags: [], effort: 3 },
	{ name: 'Flammkuchen', tags: ['Schnell'], effort: 2 },
	{ name: 'Pfannkuchen', tags: [], effort: 1, liked: true }
];

/** The meal with the one open request. */
export const FIXTURE_REQUESTED_MEAL = 'Flammkuchen';

/** The meal planned for today's dinner (always on the first page of the plan). */
export const FIXTURE_PLANNED_MEAL = 'Spaghetti Bolognese';
export const FIXTURE_PLANNED_SLOT = 'dinner';

/** Ids are assigned at seed time; global setup writes them here for specs that need them. */
export const FIXTURE_IDS_ENV = 'E2E_FIXTURE_IDS';

export type FixtureIds = {
	householdId: string;
	userId: string;
	meals: Record<string, string>;
	tags: Record<string, string>;
	categoryId: string;
	requestId: string;
	plannedItemId: string;
	plannedDate: string;
};

/** The ids seeded by global setup (available in test workers). */
export function fixtureIds(): FixtureIds {
	const raw = process.env[FIXTURE_IDS_ENV];
	if (!raw) throw new Error(`${FIXTURE_IDS_ENV} is not set: run the specs through playwright test`);
	return JSON.parse(raw) as FixtureIds;
}
