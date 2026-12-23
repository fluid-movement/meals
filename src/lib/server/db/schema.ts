import type { JSONContent } from '@tiptap/core';
import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	date,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { SLOTS, type PlanSlot } from '#lib/plan-view.ts';
import { user } from './auth.schema';
import { household } from './household.schema';

// Conventions: ids are text UUIDs; dates are `date` columns read and written as YYYY-MM-DD strings
// (date maths stays in pure code); timestamps are timestamptz mapped to Date. Every data table
// carries household_id NOT NULL. Name-sorted lists order by the folded `*_normalized` column, then id.

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

// App-side defaults keep millisecond order within one transaction (now() is the transaction start);
// the column defaults cover raw SQL inserts.
const createdAt = () =>
	timestamptz('created_at')
		.notNull()
		.defaultNow()
		.$defaultFn(() => new Date());

const updatedAt = () =>
	timestamptz('updated_at')
		.notNull()
		.defaultNow()
		.$defaultFn(() => new Date())
		.$onUpdateFn(() => new Date());

export { household };

const householdId = () =>
	text('household_id')
		.notNull()
		.references(() => household.id);

/** A cookbook that meals are saved from. */
export const book = pgTable(
	'book',
	{
		id: id(),
		household_id: householdId(),
		title: text('title').notNull(),
		/** normalizeName(title): one cookbook per folded title. */
		title_normalized: text('title_normalized').notNull(),
		author: text('author')
	},
	(t) => [
		uniqueIndex('book_household_title_normalized_unique').on(t.household_id, t.title_normalized)
	]
);

export const meal = pgTable(
	'meal',
	{
		id: id(),
		household_id: householdId(),
		name: text('name').notNull(),
		/** normalizeName(name): German-folded, lowercase; used for dedupe, search and ordering. */
		name_normalized: text('name_normalized').notNull(),
		/** The editor's document, see `notes.ts`. */
		notes: jsonb('notes').$type<JSONContent>(),
		effort: smallint('effort'),
		book_id: text('book_id').references(() => book.id, { onDelete: 'set null' }),
		book_page: text('book_page'),
		liked: boolean('liked').notNull().default(false),
		external_id: text('external_id'),
		archived_at: timestamptz('archived_at'),
		created_at: createdAt(),
		updated_at: updatedAt()
	},
	(t) => [
		uniqueIndex('meal_household_external_id_unique')
			.on(t.household_id, t.external_id)
			.where(sql`${t.external_id} is not null`),
		index('meal_household_name_normalized_idx').on(t.household_id, t.name_normalized),
		index('meal_household_archived_idx').on(t.household_id, t.archived_at),
		check('meal_effort_range', sql`${t.effort} is null or ${t.effort} between 1 and 3`)
	]
);

/** A website that meals are saved from. Rows come from the links and may outlive their last one. */
export const website = pgTable(
	'website',
	{
		id: id(),
		household_id: householdId(),
		/** hostOf(url_normalized), such as "chefkoch.de". */
		host: text('host').notNull()
	},
	(t) => [uniqueIndex('website_household_host_unique').on(t.household_id, t.host)]
);

export const mealUrl = pgTable('meal_url', {
	id: id(),
	household_id: householdId(),
	meal_id: text('meal_id')
		.notNull()
		.references(() => meal.id, { onDelete: 'cascade' }),
	url: text('url').notNull(),
	url_normalized: text('url_normalized').notNull(),
	/** NULL for a link without a host. */
	website_id: text('website_id').references(() => website.id, { onDelete: 'set null' }),
	sort_order: integer('sort_order').notNull().default(0)
});

export const tagCategory = pgTable(
	'tag_category',
	{
		id: id(),
		household_id: householdId(),
		name: text('name').notNull(),
		normalized: text('normalized').notNull()
	},
	(t) => [uniqueIndex('tag_category_household_normalized_unique').on(t.household_id, t.normalized)]
);

export const tag = pgTable(
	'tag',
	{
		id: id(),
		household_id: householdId(),
		name: text('name').notNull(),
		normalized: text('normalized').notNull(),
		category_id: text('category_id').references(() => tagCategory.id, { onDelete: 'set null' })
	},
	(t) => [uniqueIndex('tag_household_normalized_unique').on(t.household_id, t.normalized)]
);

export const tagAlias = pgTable(
	'tag_alias',
	{
		id: id(),
		household_id: householdId(),
		tag_id: text('tag_id')
			.notNull()
			.references(() => tag.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		normalized: text('normalized').notNull()
	},
	(t) => [uniqueIndex('tag_alias_household_normalized_unique').on(t.household_id, t.normalized)]
);

export const mealTag = pgTable(
	'meal_tag',
	{
		household_id: householdId(),
		meal_id: text('meal_id')
			.notNull()
			.references(() => meal.id, { onDelete: 'cascade' }),
		tag_id: text('tag_id')
			.notNull()
			.references(() => tag.id, { onDelete: 'cascade' })
	},
	(t) => [
		primaryKey({ columns: [t.meal_id, t.tag_id] }),
		index('meal_tag_household_tag_idx').on(t.household_id, t.tag_id)
	]
);

/** Every row is an open request: rows are deleted when fulfilled or removed. */
export const requestedMeal = pgTable(
	'requested_meal',
	{
		id: id(),
		household_id: householdId(),
		meal_id: text('meal_id')
			.notNull()
			.references(() => meal.id, { onDelete: 'cascade' }),
		requested_by: text('requested_by').references(() => user.id, { onDelete: 'set null' }),
		note: text('note'),
		requested_at: timestamptz('requested_at')
			.notNull()
			.defaultNow()
			.$defaultFn(() => new Date())
	},
	(t) => [uniqueIndex('requested_meal_household_meal_unique').on(t.household_id, t.meal_id)]
);

export type Slot = PlanSlot;

export const plannedItem = pgTable(
	'planned_item',
	{
		id: id(),
		household_id: householdId(),
		/** Local date, read and written as YYYY-MM-DD. */
		date: date('date', { mode: 'string' }).notNull(),
		slot: text('slot', { enum: SLOTS }).notNull(),
		// Meals are archived, never hard-deleted, so the plan (and derived history) never breaks.
		meal_id: text('meal_id')
			.notNull()
			.references(() => meal.id, { onDelete: 'restrict' }),
		sort_order: integer('sort_order').notNull().default(0),
		note: text('note'),
		cook_user_id: text('cook_user_id').references(() => user.id, { onDelete: 'set null' }),
		created_at: createdAt(),
		updated_at: updatedAt()
	},
	(t) => [
		index('planned_item_household_date_idx').on(t.household_id, t.date),
		check(
			'planned_item_slot_valid',
			sql`${t.slot} in (${sql.raw(SLOTS.map((s) => `'${s}'`).join(', '))})`
		)
	]
);

export * from './auth.schema';
