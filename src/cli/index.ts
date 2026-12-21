import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import { createAuth } from '../lib/server/auth';
import {
	CliError,
	createUser,
	deleteUser,
	linkUser,
	listUsers,
	normalizeEmail,
	resetPassword
} from './commands';
import { openExistingDb } from './open-db';

const USAGE = `Usage: cli user <command>

  user create <email> [--name <name>] [--household <name|id>] [--password-stdin]
  user list
  user reset-password <email> [--password-stdin]
  user delete <email> --confirm
  user link <email> --household <id>

Environment: DATA_DIR (default ./data), BETTER_AUTH_SECRET (required).
The CLI never runs migrations and never creates the database.`;

function readLine(prompt: string, muted: boolean): Promise<string> {
	return new Promise((resolveLine, reject) => {
		const output = new Writable({
			write(chunk: Buffer, _enc, cb) {
				if (!muted) process.stderr.write(chunk);
				cb();
			}
		});
		const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
		process.stderr.write(prompt);
		rl.once('line', (line) => {
			if (muted) process.stderr.write('\n');
			rl.close();
			resolveLine(line);
		});
		rl.once('close', () => reject(new CliError('No input received.')));
	});
}

async function readPassword(fromStdin: boolean, confirm: boolean): Promise<string> {
	if (fromStdin) {
		const chunks: Buffer[] = [];
		for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
		const first = Buffer.concat(chunks).toString('utf8').split(/\r?\n/)[0];
		if (!first) throw new CliError('Expected a password on stdin.');
		return first;
	}
	if (!process.stdin.isTTY) {
		throw new CliError('No terminal available: pipe the password and pass --password-stdin.');
	}
	const password = await readLine('Password: ', true);
	if (confirm && (await readLine('Repeat password: ', true)) !== password) {
		throw new CliError('Passwords do not match.');
	}
	return password;
}

async function main(argv: string[]) {
	const { positionals, values } = parseArgs({
		args: argv,
		allowPositionals: true,
		options: {
			name: { type: 'string' },
			household: { type: 'string' },
			'password-stdin': { type: 'boolean', default: false },
			confirm: { type: 'boolean', default: false },
			help: { type: 'boolean', short: 'h', default: false }
		}
	});
	const [group, command, email] = positionals;
	if (values.help || group !== 'user' || !command) {
		console.log(USAGE);
		return values.help ? 0 : 1;
	}

	const secret = process.env.BETTER_AUTH_SECRET;
	if (!secret) throw new CliError('BETTER_AUTH_SECRET is not set.');
	const db = openExistingDb(process.env.DATA_DIR || './data');
	try {
		const auth = createAuth(db, { secret, baseURL: process.env.ORIGIN || 'http://localhost' });
		const ctx = { db, auth };
		switch (command) {
			case 'create': {
				normalizeEmail(email);
				const password = await readPassword(values['password-stdin'], true);
				const result = await createUser(ctx, {
					email,
					name: values.name,
					household: values.household,
					password
				});
				console.log(
					`Created user ${email} in household ${result.householdId}${result.householdCreated ? ' (new)' : ''}.`
				);
				break;
			}
			case 'list': {
				const users = listUsers(db);
				if (users.length === 0) console.log('No users.');
				for (const u of users)
					console.log(`${u.email}\t${u.name}\t${u.household} (${u.householdId})`);
				break;
			}
			case 'reset-password': {
				normalizeEmail(email);
				const password = await readPassword(values['password-stdin'], true);
				await resetPassword(ctx, email, password);
				console.log(`Password reset for ${email}; all sessions were deleted.`);
				break;
			}
			case 'delete':
				await deleteUser(ctx, email, values.confirm);
				console.log(`Deleted user ${email}.`);
				break;
			case 'link':
				await linkUser(ctx, email, values.household);
				console.log(`Moved ${email} to household ${values.household}; sessions were deleted.`);
				break;
			default:
				console.log(USAGE);
				return 1;
		}
		return 0;
	} finally {
		db.$client.close();
	}
}

main(process.argv.slice(2)).then(
	(code) => process.exit(code),
	(error: unknown) => {
		console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
		process.exit(1);
	}
);
