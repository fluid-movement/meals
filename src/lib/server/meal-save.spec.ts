import { beforeEach, describe, expect, it } from 'vitest';
import { mealSchema } from '#lib/meal-schema.ts';
import { household, meal, tag } from './db/schema';
import { saveMeal, type SaveMealResult } from './meal-save';
import { createTag, deleteTag, getMealTags, mergeTags } from './tags';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}
const addTag = async (householdId: string, name: string) =>
	(await createTag(t.db, householdId, name))!.id;
const input = (name: string) => mealSchema.parse({ name });
const idOf = (result: SaveMealResult) => {
	if (!result.ok) throw new Error(result.reason);
	return result.id;
};
const picked = (id: string | null, name: string) => ({ id, name, category_id: null });
const tagNames = async (mealId: string) =>
	(await getMealTags(t.db, home, mealId)).map((x) => x.name);
const allTagNames = async () => (await t.db.select().from(tag)).map((x) => x.name).sort();

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('saveMeal', () => {
	it('keeps the other tags when picked ones were deleted, merged or are foreign', async () => {
		const deleted = await addTag(home, 'Weg');
		const merged = await addTag(home, 'Nudel');
		const survivor = await addTag(home, 'Pasta');
		const foreign = await addTag(other, 'Fremd');
		await deleteTag(t.db, home, deleted);
		await mergeTags(t.db, home, merged, survivor);

		const id = idOf(
			await saveMeal(t.db, home, null, input('Gericht'), [
				picked(deleted, 'Weg'),
				picked(merged, 'Nudel'),
				picked(foreign, 'Fremd'),
				picked(null, 'Neu')
			])
		);

		expect(await tagNames(id)).toEqual(['Neu', 'Pasta']);
		expect(await allTagNames()).toEqual(['Fremd', 'Neu', 'Pasta']);
		expect(await getMealTags(t.db, other, id)).toEqual([]);
	});

	it("resolves a foreign id by name within the household, not to the other household's tag", async () => {
		const mine = await addTag(home, 'Reis');
		const foreign = await addTag(other, 'Reis');
		const id = idOf(await saveMeal(t.db, home, null, input('G'), [picked(foreign, 'Reis')]));
		expect((await getMealTags(t.db, home, id)).map((x) => x.id)).toEqual([mine]);
	});

	it('refuses and writes nothing for a meal of another household', async () => {
		const id = idOf(await saveMeal(t.db, other, null, input('Fremd'), []));
		expect(await saveMeal(t.db, home, id, input('Meins'), [picked(null, 'Neu')])).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await allTagNames()).toEqual([]);
	});

	it('rolls back the meal create and update when saving the tags fails', async () => {
		const id = idOf(await saveMeal(t.db, home, null, input('Alt'), [picked(null, 'Eins')]));
		await t.db.$client.query(`
			create function refuse() returns trigger language plpgsql
				as $$ begin raise exception 'refused'; end $$;
			create trigger refuse before insert on meal_tag for each row execute function refuse()
		`);
		try {
			await expect(
				saveMeal(t.db, home, null, input('Neu'), [picked(null, 'Zwei')])
			).rejects.toThrow();
			await expect(
				saveMeal(t.db, home, id, input('Geändert'), [picked(null, 'Zwei')])
			).rejects.toThrow();
		} finally {
			await t.db.$client.query('drop function refuse cascade');
		}
		expect((await t.db.select().from(meal)).map((m) => m.name)).toEqual(['Alt']);
		expect(await tagNames(id)).toEqual(['Eins']);
		expect(await allTagNames()).toEqual(['Eins']);
	});

	it('never fails while a picked tag is deleted or merged at the same moment', async () => {
		const survivor = await addTag(home, 'Bleibt');
		for (let i = 0; i < 12; i++) {
			const doomed = await addTag(home, `Tag ${i}`);
			const mealId = idOf(await saveMeal(t.db, home, null, input(`G ${i}`), []));
			const save = () =>
				saveMeal(t.db, home, mealId, input(`G ${i}`), [picked(doomed, `Tag ${i}`)]);
			const remove = () =>
				i % 2 === 0 ? deleteTag(t.db, home, doomed) : mergeTags(t.db, home, doomed, survivor);
			await Promise.all(i % 4 < 2 ? [save(), remove()] : [remove(), save()]);
			expect(await tagNames(mealId)).toEqual(i % 2 === 0 ? [] : ['Bleibt']);
		}
	});
});
