import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Separate module so the generated auth schema can reference it without a circular import.
export const household = pgTable('household', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	created_at: timestamp('created_at', { withTimezone: true, mode: 'date' })
		.notNull()
		.defaultNow()
		.$defaultFn(() => new Date())
});
