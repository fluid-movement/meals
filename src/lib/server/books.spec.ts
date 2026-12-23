import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { emptyFilters } from '#lib/search-filters.ts';
import { createBook, deleteBook, getBook, listBooks, loadBookMap, updateBook } from './books';
import { household, meal } from './db/schema';
import { saveMeal } from './meal-save';
import { archiveMeal, createMeal, getMeal } from './meals';
import { listMeals } from './search';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}
async function addBook(householdId: string, title: string, author: string | null = null) {
	const result = await createBook(t.db, householdId, { title, author });
	if (!result.ok) throw new Error(result.reason);
	return result.book.id;
}
const input = (name: string, book_id?: string, book_page?: string) =>
	mealSchema.parse({ name, book_id, book_page });
const addMeal = (name: string, book_id?: string, book_page?: string) =>
	createMeal(t.db, home, input(name, book_id, book_page));
const titles = async (householdId: string) =>
	(await listBooks(t.db, householdId)).map((b) => b.title);

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('cookbooks', () => {
	it('are created, changed and listed by folded title with their active meals', async () => {
		const zoo = await addBook(home, '  Zoo   kocht ', ' Anna  B. ');
		const oven = await addBook(home, 'Ofen', '  ');
		await addMeal('Suppe', zoo);
		await archiveMeal(t.db, home, await addMeal('Alt', zoo), new Date());
		expect(await listBooks(t.db, home)).toEqual([
			{ id: oven, title: 'Ofen', author: null, meal_count: 0, archived_count: 0 },
			{ id: zoo, title: 'Zoo kocht', author: 'Anna B.', meal_count: 1, archived_count: 1 }
		]);

		const changed = await updateBook(t.db, home, zoo, { title: 'Äpfel', author: null });
		expect(changed).toMatchObject({ ok: true, book: { title: 'Äpfel', author: null } });
		expect(await titles(home)).toEqual(['Äpfel', 'Ofen']);
	});

	it('refuse a title that exists, whatever its case, spaces and umlauts, and a blank one', async () => {
		const first = await addBook(home, 'Süße Küche');
		const second = await addBook(home, 'Ofen');
		const taken = { ok: false, reason: 'title_taken' };
		const again = { title: ' SUESSE  kueche ', author: null };
		expect(await createBook(t.db, home, again)).toEqual(taken);
		expect(await updateBook(t.db, home, second, again)).toEqual(taken);
		// Its own title in another spelling is no clash.
		expect(await updateBook(t.db, home, first, again)).toMatchObject({ ok: true });
		for (const title of ['  ', '\u0301']) {
			const blank = { ok: false, reason: 'blank' };
			expect(await createBook(t.db, home, { title, author: null })).toEqual(blank);
			expect(await updateBook(t.db, home, second, { title, author: null })).toEqual(blank);
		}
		expect(await titles(home)).toEqual(['Ofen', 'SUESSE kueche']);
	});

	it('take book and page from their meals when deleted, archived ones too', async () => {
		const gone = await addBook(home, 'Weg');
		const kept = await addBook(home, 'Bleibt');
		const active = await addMeal('A', gone, '1');
		const archived = await addMeal('B', gone, '2');
		await archiveMeal(t.db, home, archived, new Date());
		const untouched = await addMeal('C', kept, '3');
		const pageOnly = await addMeal('D', undefined, '4');

		expect(await deleteBook(t.db, home, gone)).toBe(true);
		expect(await deleteBook(t.db, home, gone)).toBe(false);
		for (const id of [active, archived]) {
			expect(await getMeal(t.db, home, id)).toMatchObject({ book: null, book_page: null });
		}
		expect(await getMeal(t.db, home, untouched)).toMatchObject({
			book: { id: kept, title: 'Bleibt' },
			book_page: '3'
		});
		expect(await getMeal(t.db, home, pageOnly)).toMatchObject({ book: null, book_page: '4' });
	});

	it('stay within their household', async () => {
		const mine = await addBook(home, 'Ofen');
		const theirs = await addBook(other, 'Ofen');
		await addMeal('Suppe', mine);
		const hacked = { title: 'Hacked', author: null };
		expect(await updateBook(t.db, other, mine, hacked)).toEqual({ ok: false, reason: 'not_found' });
		expect(await deleteBook(t.db, other, mine)).toBe(false);
		expect(await getBook(t.db, other, mine)).toBeUndefined();
		expect((await loadBookMap(t.db, other)).get('ofen')?.id).toBe(theirs);
		expect(await listBooks(t.db, other)).toMatchObject([{ id: theirs, meal_count: 0 }]);
		expect(await listMeals(t.db, other, emptyFilters, null, { book_id: mine })).toEqual([]);
		expect(await titles(home)).toEqual(['Ofen']);
	});
});

it('listMeals gives the active meals of one book, also with a search text', async () => {
	const ofen = await addBook(home, 'Ofen');
	const suppen = await addBook(home, 'Suppen');
	await addMeal('Linsensuppe', suppen);
	await addMeal('Auflauf', ofen);
	await addMeal('Kürbissuppe', ofen);
	await addMeal('Ohne Suppe');
	await archiveMeal(t.db, home, await addMeal('Alte Suppe', ofen), new Date());
	const names = async (q: string) =>
		(await listMeals(t.db, home, { ...emptyFilters, q }, null, { book_id: ofen })).map((m) => [
			m.name,
			m.book_title
		]);
	expect(await names('')).toEqual([
		['Auflauf', 'Ofen'],
		['Kürbissuppe', 'Ofen']
	]);
	expect(await names('suppe')).toEqual([['Kürbissuppe', 'Ofen']]);
	const all = await listMeals(t.db, home, { ...emptyFilters, q: 'suppe' });
	expect(all.map((m) => m.book_title)).toEqual(['Ofen', 'Suppen', null]);
});

it('saveMeal refuses a foreign or deleted book and stores nothing', async () => {
	const foreign = await addBook(other, 'Fremd');
	const deleted = await addBook(home, 'Weg');
	await deleteBook(t.db, home, deleted);
	const mine = await addBook(home, 'Meins');
	const id = await addMeal('Alt', mine, '7');
	const tag = { id: null, name: 'Neu', category_id: null };
	for (const book_id of [foreign, deleted]) {
		for (const target of [null, id]) {
			expect(await saveMeal(t.db, home, target, input('Neu', book_id), [tag])).toEqual({
				ok: false,
				reason: 'book_not_found'
			});
		}
	}
	const stored = await t.db.select().from(meal).where(eq(meal.household_id, home));
	expect(stored).toMatchObject([{ name: 'Alt', book_id: mine, book_page: '7' }]);
});
