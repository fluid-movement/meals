import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { PutObjectCommand, S3Client, type ServerSideEncryption } from '@aws-sdk/client-s3';
import Database from 'better-sqlite3';
import { CliError } from './commands';

export const BACKUP_PREFIX = 'backups/';
export const LOCAL_RETENTION_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const BACKUP_NAME = /^app-(\d{8}T\d{6}Z)\.db(\.gz)?$/;

/** The one S3 call the backup needs; tests pass a fake, production an S3Client. */
export type S3Like = { send(command: PutObjectCommand): Promise<unknown> };
export type FetchLike = (
	url: string,
	init?: { signal?: AbortSignal }
) => Promise<{ ok: boolean; status: number }>;

export type BackupOptions = {
	dataDir: string;
	s3: S3Like;
	bucket: string;
	/** Server-side encryption, e.g. AES256 or aws:kms (S3_SSE). */
	sse?: string;
	/** Called with GET after a successful upload (BACKUP_PING_URL). */
	pingUrl?: string;
	fetch?: FetchLike;
	now: Date;
};

export type BackupResult = { file: string; key: string; pruned: string[] };

/** 2026-12-21T02:30:00.123Z -> 20261221T023000Z (sortable, filename-safe, UTC). */
export function backupStamp(now: Date): string {
	return now
		.toISOString()
		.replace(/\.\d{3}Z$/, 'Z')
		.replace(/[-:]/g, '');
}

function stampToTime(stamp: string): number {
	const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(stamp);
	if (!m) return NaN;
	return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

/** Throws unless PRAGMA integrity_check on the file reports ok. */
export function assertIntegrity(path: string): void {
	const db = new Database(path, { fileMustExist: true });
	try {
		const rows = db.pragma('integrity_check') as { integrity_check: string }[];
		const result = rows.map((r) => r.integrity_check).join('; ');
		if (result !== 'ok') throw new CliError(`Integrity check failed for ${path}: ${result}`);
	} finally {
		db.close();
	}
}

/** Deletes local app-<stamp>.db(.gz) files older than LOCAL_RETENTION_DAYS (by their stamp). */
export function pruneLocalBackups(dir: string, now: Date): string[] {
	const cutoff = now.getTime() - LOCAL_RETENTION_DAYS * DAY_MS;
	const pruned: string[] = [];
	for (const name of readdirSync(dir)) {
		const m = BACKUP_NAME.exec(name);
		if (m && stampToTime(m[1]) < cutoff) {
			rmSync(join(dir, name), { force: true });
			pruned.push(name);
		}
	}
	return pruned;
}

/**
 * Nightly backup: a consistent copy of DATA_DIR/app.db (VACUUM INTO, safe while the app writes),
 * integrity-checked and gzipped to DATA_DIR/backups/app-<stamp>.db.gz, uploaded to S3, then local
 * copies older than 7 days are pruned and the ping URL is called. Any failure throws.
 */
export async function runBackup(opts: BackupOptions): Promise<BackupResult> {
	const dataDir = resolve(opts.dataDir);
	const dbPath = join(dataDir, 'app.db');
	if (!existsSync(dbPath)) {
		throw new CliError(`Database ${dbPath} does not exist. Check DATA_DIR and the volume mount.`);
	}
	const dir = join(dataDir, 'backups');
	mkdirSync(dir, { recursive: true });
	const name = `app-${backupStamp(opts.now)}.db`;
	const raw = join(dir, name);
	const file = `${raw}.gz`;

	try {
		const source = new Database(dbPath, { fileMustExist: true });
		try {
			source.prepare('VACUUM INTO ?').run(raw);
		} finally {
			source.close();
		}
		assertIntegrity(raw);
		writeFileSync(file, gzipSync(readFileSync(raw)));
	} catch (error) {
		rmSync(file, { force: true });
		throw error;
	} finally {
		rmSync(raw, { force: true });
	}

	const key = `${BACKUP_PREFIX}${name}.gz`;
	await opts.s3.send(
		new PutObjectCommand({
			Bucket: opts.bucket,
			Key: key,
			Body: readFileSync(file),
			ContentType: 'application/gzip',
			...(opts.sse ? { ServerSideEncryption: opts.sse as ServerSideEncryption } : {})
		})
	);

	const pruned = pruneLocalBackups(dir, opts.now);

	if (opts.pingUrl) {
		const doFetch = opts.fetch ?? globalThis.fetch;
		const res = await doFetch(opts.pingUrl, { signal: AbortSignal.timeout(10_000) });
		if (!res.ok) throw new CliError(`Backup uploaded, but the ping URL returned ${res.status}.`);
	}
	return { file, key, pruned };
}

export type BackupEnv = {
	S3_ENDPOINT?: string;
	S3_REGION?: string;
	S3_BUCKET?: string;
	S3_ACCESS_KEY_ID?: string;
	S3_SECRET_ACCESS_KEY?: string;
	S3_SSE?: string;
};

/** Builds the S3 client from the environment; throws listing every missing variable. */
export function s3FromEnv(env: BackupEnv): { s3: S3Client; bucket: string; sse?: string } {
	const required = [
		'S3_ENDPOINT',
		'S3_REGION',
		'S3_BUCKET',
		'S3_ACCESS_KEY_ID',
		'S3_SECRET_ACCESS_KEY'
	] as const;
	const missing = required.filter((k) => !env[k]);
	if (missing.length > 0) throw new CliError(`Missing environment: ${missing.join(', ')}.`);
	const s3 = new S3Client({
		endpoint: env.S3_ENDPOINT,
		region: env.S3_REGION,
		// Path-style works with every S3-compatible provider (MinIO, Garage, R2, ...).
		forcePathStyle: true,
		credentials: {
			accessKeyId: env.S3_ACCESS_KEY_ID!,
			secretAccessKey: env.S3_SECRET_ACCESS_KEY!
		}
	});
	return { s3, bucket: env.S3_BUCKET!, sse: env.S3_SSE || undefined };
}
