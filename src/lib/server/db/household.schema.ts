import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Separate module so the generated auth schema can reference it without a circular import.
export const household = sqliteTable('household', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	created_at: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});
