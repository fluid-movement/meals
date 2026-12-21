import { spawnSync } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { PutObjectCommand } from '@aws-sdk/client-s3';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { household, meal } from '../lib/server/db/schema';
import { createTestDb, type TestDb } from '../lib/server/test/db';
import { runBackup, type S3Like } from './backup';
import { runRestore } from './restore';

const NOW = new Date('2026-12-21T02:30:00.123Z');
let t: TestDb;

beforeEach(() => {
	t = createTestDb();
	const h = t.db.insert(household).values({ name: 'Home' }).returning().get();
	t.db
		.insert(meal)
		.values([
			{ household_id: h.id, name: 'Soup', name_normalized: 'soup' },
			{ household_id: h.id, name: 'Pasta', name_normalized: 'pasta' }
		])
		.run();
	// The rows stay in app.db-wal: the backup must still see them.
});
afterEach(() => t.cleanup());

function fakeS3() {
	const inputs: PutObjectCommand['input'][] = [];
	const s3: S3Like = {
		send: (command) => {
			inputs.push(command.input);
			return Promise.resolve({});
		}
	};
	return { s3, inputs };
}

function mealNames(path: string): string[] {
	const db = new Database(path, { readonly: true });
	try {
		return (db.prepare('select name from meal order by name').all() as { name: string }[]).map(
			(r) => r.name
		);
	} finally {
		db.close();
	}
}

describe('backup', () => {
	it('uploads a gzipped, integrity-checked copy with the data and prunes old local copies', async () => {
		const backups = join(t.dir, 'backups');
		mkdirSync(backups);
		writeFileSync(join(backups, 'app-20261213T023000Z.db.gz'), 'old'); // 8 days old
		writeFileSync(join(backups, 'app-20261215T023000Z.db.gz'), 'recent'); // 6 days old
		writeFileSync(join(backups, 'pre-migrate-20261101T000000000Z.db'), 'not ours');
		const { s3, inputs } = fakeS3();
		const ping = vi.fn(() => Promise.resolve({ ok: true, status: 200 }));

		const result = await runBackup({
			dataDir: t.dir,
			s3,
			bucket: 'meals',
			sse: 'AES256',
			pingUrl: 'https://ping.example/abc',
			fetch: ping,
			now: NOW
		});

		expect(result.file).toBe(join(backups, 'app-20261221T023000Z.db.gz'));
		expect(inputs).toHaveLength(1);
		expect(inputs[0]).toMatchObject({
			Bucket: 'meals',
			Key: 'backups/app-20261221T023000Z.db.gz',
			ServerSideEncryption: 'AES256'
		});
		expect(Buffer.compare(inputs[0].Body as Buffer, readFileSync(result.file))).toBe(0);

		const copy = join(t.dir, 'check.db');
		writeFileSync(copy, gunzipSync(readFileSync(result.file)));
		const db = new Database(copy, { readonly: true });
		expect(db.pragma('integrity_check', { simple: true })).toBe('ok');
		db.close();
		expect(mealNames(copy)).toEqual(['Pasta', 'Soup']);

		expect(readdirSync(backups).sort()).toEqual([
			'app-20261215T023000Z.db.gz',
			'app-20261221T023000Z.db.gz',
			'pre-migrate-20261101T000000000Z.db'
		]);
		expect(ping).toHaveBeenCalledExactlyOnceWith('https://ping.example/abc', expect.anything());
	});

	it('fails without calling the ping URL when the upload fails', async () => {
		const ping = vi.fn(() => Promise.resolve({ ok: true, status: 200 }));
		const s3: S3Like = { send: () => Promise.reject(new Error('AccessDenied')) };
		await expect(
			runBackup({
				dataDir: t.dir,
				s3,
				bucket: 'meals',
				pingUrl: 'https://ping.example/abc',
				fetch: ping,
				now: NOW
			})
		).rejects.toThrow('AccessDenied');
		expect(ping).not.toHaveBeenCalled();
	});

	it('`cli backup` exits non-zero and does not ping when S3 is unreachable', async () => {
		let pings = 0;
		const server = createServer((_req, res) => {
			pings++;
			res.end('ok');
		});
		await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
		const port = (server.address() as AddressInfo).port;
		try {
			const run = spawnSync('pnpm', ['exec', 'tsx', 'src/cli/index.ts', 'backup'], {
				encoding: 'utf8',
				env: {
					...process.env,
					DATA_DIR: t.dir,
					S3_ENDPOINT: 'http://127.0.0.1:1',
					S3_REGION: 'us-east-1',
					S3_BUCKET: 'meals',
					S3_ACCESS_KEY_ID: 'key',
					S3_SECRET_ACCESS_KEY: 'secret',
					BACKUP_PING_URL: `http://127.0.0.1:${port}/ping`
				}
			});
			expect(run.status).not.toBe(0);
			expect(run.stderr).toMatch(/Error:/);
			expect(pings).toBe(0);
		} finally {
			server.close();
		}
	}, 60_000);
});

describe('restore', () => {
	it('replaces app.db, removes -wal/-shm and the restored DB has the rows', async () => {
		const { s3 } = fakeS3();
		const { file } = await runBackup({ dataDir: t.dir, s3, bucket: 'meals', now: NOW });
		const dataDir = mkdtempSync(join(tmpdir(), 'meal-inspo-restore-'));
		try {
			writeFileSync(join(dataDir, 'app.db'), 'stale');
			writeFileSync(join(dataDir, 'app.db-wal'), 'stale wal');
			writeFileSync(join(dataDir, 'app.db-shm'), 'stale shm');

			expect(() => runRestore({ dataDir, backupFile: file, confirm: false })).toThrow(/--confirm/);
			runRestore({ dataDir, backupFile: file, confirm: true });

			expect(readdirSync(dataDir)).toEqual(['app.db']);
			expect(mealNames(join(dataDir, 'app.db'))).toEqual(['Pasta', 'Soup']);
		} finally {
			rmSync(dataDir, { recursive: true, force: true });
		}
	});

	it('refuses a corrupt backup and keeps the current app.db', () => {
		const dataDir = mkdtempSync(join(tmpdir(), 'meal-inspo-restore-'));
		try {
			writeFileSync(join(dataDir, 'app.db'), 'current');
			const bad = join(dataDir, 'bad.db');
			writeFileSync(bad, 'not a database at all, just text');
			expect(() => runRestore({ dataDir, backupFile: bad, confirm: true })).toThrow();
			expect(readFileSync(join(dataDir, 'app.db'), 'utf8')).toBe('current');
			expect(existsSync(join(dataDir, 'app.db-wal'))).toBe(false);
			expect(readdirSync(dataDir).sort()).toEqual(['app.db', 'bad.db']);
		} finally {
			rmSync(dataDir, { recursive: true, force: true });
		}
	});
});
