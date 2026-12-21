// Finds emoji codepoints in source files: the UI has none (user data may, but it never lives in src).
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/u;
const TEXT = /\.(ts|js|svelte|html|css|json|svg|md)$/;

/** Tests and user-data fixtures may hold emojis on purpose. */
function skipped(path: string): boolean {
	return /\.(spec|test)\.[jt]s$/.test(path) || /(^|\/)[^/]*fixtures?[^/]*\//.test(path);
}

/** Returns `file:line: text` for every line that contains an emoji codepoint. */
export function emojiHits(files: Iterable<{ path: string; text: string }>): string[] {
	const hits: string[] = [];
	for (const { path, text } of files) {
		if (skipped(path)) continue;
		text.split('\n').forEach((line, i) => {
			if (EMOJI.test(line)) hits.push(`${path}:${i + 1}: ${line.trim()}`);
		});
	}
	return hits;
}

function* walk(dir: string): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) yield* walk(path);
		else if (TEXT.test(entry.name)) yield path;
	}
}

/** The text files under `root`, with paths relative to it. */
export function* sourceFiles(root: string): Generator<{ path: string; text: string }> {
	for (const path of walk(root)) {
		yield { path: relative(root, path).split('\\').join('/'), text: readFileSync(path, 'utf8') };
	}
}
