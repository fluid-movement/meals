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
	normalizeUsername,
	resetPassword
} from './commands';
import { openExistingDb } from './open-db';
import { runBackup, s3FromEnv } from './backup';
import { runRestore } from './restore';

const USAGE = `Usage: cli user <command> | cli backup | cli restore <backup file> --confirm

  backup                               VACUUM INTO + gzip to DATA_DIR/backups, upload to S3,
                                       prune local copies older than 7 days, call BACKUP_PING_URL
  restore <file> --confirm             replace DATA_DIR/app.db with a backup (.db.gz or .db);
                                       only while the app is stopped
  user create <username> [--name <display name>] [--household <name|id>] [--password-stdin]
  user list
  user reset-password <username> [--password-stdin]
  user delete <username> --confirm
  user link <username> --household <id>

Usernames: 3-32 characters, letters, digits, "_", "." or "-"; stored lowercase, login ignores case.
The display name defaults to the username.

Environment: DATA_DIR (default ./data); BETTER_AUTH_SECRET (user commands);
S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, optional S3_SSE
and BACKUP_PING_URL (backup).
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
	const [group, command, usernameArg] = positionals;
	const dataDir = process.env.DATA_DIR || './data';
	if (!values.help && group === 'backup') {
		const { s3, bucket, sse } = s3FromEnv(process.env);
		try {
			const result = await runBackup({
				dataDir,
				s3,
				bucket,
				sse,
				pingUrl: process.env.BACKUP_PING_URL || undefined,
				now: new Date()
			});
			console.log(`Backup ${result.file} uploaded to s3://${bucket}/${result.key}.`);
			if (result.pruned.length > 0) console.log(`Pruned ${result.pruned.join(', ')}.`);
		} finally {
			s3.destroy();
		}
		return 0;
	}
	if (!values.help && group === 'restore' && command) {
		const target = runRestore({ dataDir, backupFile: command, confirm: values.confirm });
		console.log(`Restored ${command} to ${target}. Start the app and check /healthz.`);
		return 0;
	}
	if (values.help || group !== 'user' || !command) {
		console.log(USAGE);
		return values.help ? 0 : 1;
	}

	const secret = process.env.BETTER_AUTH_SECRET;
	if (!secret)
		throw new CliError(
			'BETTER_AUTH_SECRET is not set. Set it in the environment: locally in .env (loaded by `pnpm cli`, or run `node --env-file-if-exists=.env dist/cli.js`), when deployed in the container environment variables.'
		);
	const db = openExistingDb(dataDir);
	try {
		const auth = createAuth(db, { secret, baseURL: process.env.ORIGIN || 'http://localhost' });
		const ctx = { db, auth };
		switch (command) {
			case 'create': {
				const username = normalizeUsername(usernameArg);
				const password = await readPassword(values['password-stdin'], true);
				const result = await createUser(ctx, {
					username,
					name: values.name,
					household: values.household,
					password
				});
				console.log(
					`Created user ${username} in household ${result.householdId}${result.householdCreated ? ' (new)' : ''}.`
				);
				break;
			}
			case 'list': {
				const users = listUsers(db);
				if (users.length === 0) console.log('No users.');
				for (const u of users)
					console.log(`${u.username}\t${u.name}\t${u.household} (${u.householdId})`);
				break;
			}
			case 'reset-password': {
				const username = normalizeUsername(usernameArg);
				const password = await readPassword(values['password-stdin'], true);
				await resetPassword(ctx, username, password);
				console.log(`Password reset for ${username}; all sessions were deleted.`);
				break;
			}
			case 'delete': {
				const username = normalizeUsername(usernameArg);
				await deleteUser(ctx, username, values.confirm);
				console.log(`Deleted user ${username}.`);
				break;
			}
			case 'link': {
				const username = normalizeUsername(usernameArg);
				await linkUser(ctx, username, values.household);
				console.log(`Moved ${username} to household ${values.household}; sessions were deleted.`);
				break;
			}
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
