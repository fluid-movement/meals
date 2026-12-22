import { beforeEach, describe, expect, it } from 'vitest';
import { household, tag } from './db/schema';
import { suggestedTags } from './metadata-tags';
import { createTag, updateTag } from './tags';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

const addHousehold = async (name: string) =>
	(await t.db.insert(household).values({ name }).returning())[0].id;

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('suggestedTags', () => {
	it('resolves names and aliases to existing tags and never creates tags', async () => {
		const pasta = (await createTag(t.db, home, 'Pasta'))!;
		const veg = (await createTag(t.db, home, 'Vegetarisch'))!;
		// "Vegetarisch" stays as an alias
		await updateTag(t.db, home, veg.id, { name: 'Veggie', category_id: null });
		const before = (await t.db.select().from(tag)).length;

		expect(
			await suggestedTags(t.db, home, ['pasta', 'vegetarisch', 'Italienisch', 'Veggie'])
		).toEqual([
			{ id: pasta.id, name: 'Pasta', category_id: null },
			{ id: veg.id, name: 'Veggie', category_id: null },
			{ id: null, name: 'Italienisch', category_id: null }
		]);
		expect(await t.db.select().from(tag)).toHaveLength(before);
	});

	it('only resolves tags of the own household', async () => {
		await createTag(t.db, other, 'Pasta');
		expect(await suggestedTags(t.db, home, ['Pasta'])).toEqual([
			{ id: null, name: 'Pasta', category_id: null }
		]);
	});
});
