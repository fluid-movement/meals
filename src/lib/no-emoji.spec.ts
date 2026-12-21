import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emojiHits, sourceFiles } from '#lib/server/test/emoji-scan.ts';

// The UI uses lucide icons, never emojis (user-entered data is untouched and never lives in src).
describe('no emojis in src', () => {
	it('src contains no emoji codepoints outside specs and fixtures', () => {
		expect(emojiHits(sourceFiles(join(import.meta.dirname, '..')))).toEqual([]);
	});

	it('reports a planted emoji, variation selector or joiner with file:line', () => {
		const pizza = '\u{1F355}';
		const heart = '\u2764\uFE0F';
		const zwj = '\u200D';
		const hits = emojiHits([
			{ path: 'routes/page.svelte', text: `<p>ok</p>\n<p>${pizza} Pizza</p>\n` },
			{ path: 'lib/i18n/de.ts', text: `export const a = 'Herz${heart}';\n` },
			{ path: 'lib/zwj.ts', text: `const x = 'a${zwj}b';\n` },
			{ path: 'lib/x.spec.ts', text: `const y = '${pizza}';\n` },
			{ path: 'lib/import-export/fixtures/meals.json', text: `{"name": "${pizza}"}\n` },
			{ path: 'lib/server/metadata.fixtures/a.html', text: `<h1>${pizza}</h1>\n` }
		]);

		expect(hits).toEqual([
			`routes/page.svelte:2: <p>${pizza} Pizza</p>`,
			`lib/i18n/de.ts:1: export const a = 'Herz${heart}';`,
			`lib/zwj.ts:1: const x = 'a${zwj}b';`
		]);
	});
});
