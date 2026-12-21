// Post-processes the Better Auth generated schema: the CLI cannot reference tables it does not
// own, so the user.household_id -> household(id) foreign key is added here.
import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/server/db/auth.schema.ts';
const source = readFileSync(file, 'utf8');
const column = 'household_id: text("household_id").notNull(),';

if (!source.includes(column)) {
	throw new Error(`patch-auth-schema: expected \`${column}\` in ${file}`);
}

const patched =
	`import { household } from './household.schema';\n` +
	source.replace(
		column,
		'household_id: text("household_id").notNull().references(() => household.id),'
	);

writeFileSync(file, patched);
