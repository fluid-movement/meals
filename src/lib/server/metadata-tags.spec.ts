import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { household, tag } from './db/schema';
import { suggestedTags } from './metadata-tags';
import { createTag, renameTag } from './tags';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

const addHousehold = (name: string) =>
	t.db.insert(household).values({ name }).returning().all()[0].id;

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('Home');
	other = addHousehold('Other');
});
afterEach(() => t.cleanup());

describe('suggestedTags', () => {
	it('resolves names and aliases to existing tags and never creates tags', () => {
		const pasta = createTag(t.db, home, 'Pasta')!;
		const veg = createTag(t.db, home, 'Vegetarisch')!;
		renameTag(t.db, home, veg.id, 'Veggie'); // "Vegetarisch" stays as an alias
		const before = t.db.select().from(tag).all().length;

		expect(suggestedTags(t.db, home, ['pasta', 'vegetarisch', 'Italienisch', 'Veggie'])).toEqual([
			{ id: pasta.id, name: 'Pasta', category_id: null },
			{ id: veg.id, name: 'Veggie', category_id: null },
			{ id: null, name: 'Italienisch', category_id: null }
		]);
		expect(t.db.select().from(tag).all()).toHaveLength(before);
	});

	it('only resolves tags of the own household', () => {
		createTag(t.db, other, 'Pasta');
		expect(suggestedTags(t.db, home, ['Pasta'])).toEqual([
			{ id: null, name: 'Pasta', category_id: null }
		]);
	});
});
