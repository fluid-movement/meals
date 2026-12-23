// Cookbook data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every query and write is scoped to it.
import { and, asc, eq, sql } from 'drizzle-orm';
import { normalizeName } from '#lib/normalize.ts';
import { book, meal } from './db/schema';
import { householdWrite, type ReadDb } from './db/write';

export type Book = typeof book.$inferSelect;
export type BookListItem = Pick<Book, 'id' | 'title' | 'author'> & {
	/** Active meals, as `listMeals` lists them for the book. */
	meal_count: number;
	/** Archived meals; they lose the book too when it is deleted. */
	archived_count: number;
};
export type BookInput = { title: string; author: string | null };
export type BookFailure = 'blank' | 'title_taken' | 'not_found';
export type BookResult = { ok: true; book: Book } | { ok: false; reason: BookFailure };

const refuse = (reason: BookFailure): BookResult => ({ ok: false, reason });

const scoped = (householdId: string, id: string) =>
	and(eq(book.id, id), eq(book.household_id, householdId));

const collapsed = (value: string) => value.trim().replace(/\s+/g, ' ');

/** The columns of the input, with the title folded; an empty author becomes NULL. */
function bookColumns(input: BookInput) {
	const title = collapsed(input.title);
	return {
		title,
		title_normalized: normalizeName(title),
		author: collapsed(input.author ?? '') || null
	};
}

export async function getBook(
	db: ReadDb,
	householdId: string,
	id: string
): Promise<Book | undefined> {
	const [row] = await db.select().from(book).where(scoped(householdId, id));
	return row;
}

/** Every cookbook of the household by its folded title. */
export async function loadBookMap(db: ReadDb, householdId: string): Promise<Map<string, Book>> {
	const books = await db.select().from(book).where(eq(book.household_id, householdId));
	return new Map(books.map((row) => [row.title_normalized, row]));
}

async function titleOwner(db: ReadDb, householdId: string, title_normalized: string) {
	const [row] = await db
		.select({ id: book.id })
		.from(book)
		.where(and(eq(book.household_id, householdId), eq(book.title_normalized, title_normalized)));
	return row?.id;
}

/** Creates a cookbook. The title is taken if another one has the same folded title. */
export async function createBook(
	db: ReadDb,
	householdId: string,
	input: BookInput
): Promise<BookResult> {
	const columns = bookColumns(input);
	if (!columns.title_normalized) return refuse('blank');
	return householdWrite(db, householdId, async (tx) => {
		if (await titleOwner(tx, householdId, columns.title_normalized)) return refuse('title_taken');
		const [row] = await tx
			.insert(book)
			.values({ household_id: householdId, ...columns })
			.returning();
		return { ok: true, book: row };
	});
}

/** Replaces title and author. The title is taken if another cookbook has the same folded title. */
export async function updateBook(
	db: ReadDb,
	householdId: string,
	id: string,
	input: BookInput
): Promise<BookResult> {
	const columns = bookColumns(input);
	if (!columns.title_normalized) return refuse('blank');
	return householdWrite(db, householdId, async (tx) => {
		const owner = await titleOwner(tx, householdId, columns.title_normalized);
		if (owner && owner !== id) return refuse('title_taken');
		const [row] = await tx.update(book).set(columns).where(scoped(householdId, id)).returning();
		return row ? { ok: true, book: row } : refuse('not_found');
	});
}

/**
 * Deletes a cookbook. Its meals stay, archived ones too, and lose book and page. False if it is not
 * in the household.
 */
export function deleteBook(db: ReadDb, householdId: string, id: string): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		if (!(await getBook(tx, householdId, id))) return false;
		await tx
			.update(meal)
			.set({ book_id: null, book_page: null })
			.where(and(eq(meal.household_id, householdId), eq(meal.book_id, id)));
		await tx.delete(book).where(scoped(householdId, id));
		return true;
	});
}

/** All cookbooks of the household by title, with the number of meals saved from each. */
export function listBooks(db: ReadDb, householdId: string): Promise<BookListItem[]> {
	const meals = (archived: boolean) =>
		sql<number>`(count(${meal.id}) filter (where (${meal.archived_at} is not null) = ${archived}))::int`;
	return db
		.select({
			id: book.id,
			title: book.title,
			author: book.author,
			meal_count: meals(false),
			archived_count: meals(true)
		})
		.from(book)
		.leftJoin(meal, and(eq(meal.book_id, book.id), eq(meal.household_id, householdId)))
		.where(eq(book.household_id, householdId))
		.groupBy(book.id)
		.orderBy(asc(book.title_normalized), asc(book.id));
}
