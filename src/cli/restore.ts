import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { assertIntegrity } from './backup';
import { CliError } from './commands';

const isGzip = (bytes: Buffer) => bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;

function removeSidecars(path: string): void {
	rmSync(`${path}-wal`, { force: true });
	rmSync(`${path}-shm`, { force: true });
	rmSync(`${path}-journal`, { force: true });
}

/**
 * Replaces DATA_DIR/app.db with a backup (gzipped or plain). Run only while the app is stopped.
 * Decompresses to a temp file next to app.db, runs PRAGMA integrity_check, deletes
 * app.db-wal/-shm and atomically renames the temp file over app.db.
 */
export function runRestore(opts: {
	dataDir: string;
	backupFile: string;
	confirm: boolean;
}): string {
	if (!opts.confirm) {
		throw new CliError('Refusing to replace the database without --confirm. Stop the app first.');
	}
	const source = resolve(opts.backupFile);
	if (!existsSync(source)) throw new CliError(`Backup file ${source} does not exist.`);
	const dataDir = resolve(opts.dataDir);
	if (!existsSync(dataDir)) throw new CliError(`DATA_DIR ${dataDir} does not exist.`);
	const target = join(dataDir, 'app.db');
	const temp = join(dataDir, `app.db.restore-${process.pid}.tmp`);

	try {
		const bytes = readFileSync(source);
		writeFileSync(temp, isGzip(bytes) ? gunzipSync(bytes) : bytes);
		assertIntegrity(temp);
		removeSidecars(temp);
		removeSidecars(target);
		renameSync(temp, target);
	} catch (error) {
		rmSync(temp, { force: true });
		removeSidecars(temp);
		throw error;
	}
	return target;
}
