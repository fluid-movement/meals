// Post-processes the Better Auth generated schema. Fails loudly if a line it expects is missing.
// - user.household_id -> household(id) foreign key: the CLI cannot reference tables it does not own.
// - user.username NOT NULL: it is the login identifier; the plugin declares it optional.
// - a comment on user.email: Better Auth's core schema requires it, the app stores a synthetic value.
import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/server/db/auth.schema.ts';
let source = readFileSync(file, 'utf8');

const replacements = [
	[
		'household_id: text("household_id").notNull(),',
		'household_id: text("household_id").notNull().references(() => household.id),'
	],
	['username: text("username").unique(),', 'username: text("username").notNull().unique(),'],
	[
		'email: text("email").notNull().unique(),',
		'// Required by Better Auth core; holds a synthetic `<username>@users.invalid` that is never\n' +
			'  // shown or used (see src/lib/server/username.ts). Login is by username.\n' +
			'  email: text("email").notNull().unique(),'
	]
];

for (const [from, to] of replacements) {
	if (!source.includes(from)) {
		throw new Error(`patch-auth-schema: expected \`${from}\` in ${file}`);
	}
	source = source.replace(from, to);
}

writeFileSync(file, `import { household } from './household.schema';\n` + source);
