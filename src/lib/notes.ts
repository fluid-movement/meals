// The notes of a meal are the document of the Tiptap editor, stored as it is. This module has the
// formats and everything that reads a document. It brings Tiptap: the meal page must not import it.
import { getSchema, type Editor, type JSONContent } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { Slice } from '@tiptap/pm/model';
import { StarterKit } from '@tiptap/starter-kit';
import { z } from 'zod';
import { de, t } from '#lib/i18n/de.ts';
import { hasNoNul, isHttpUrl, MEAL_LIMITS } from './meal-schema.ts';

/** What the toolbar offers and `notes-view.svelte` draws. */
export const extensions = [
	StarterKit.configure({
		blockquote: false,
		code: false,
		codeBlock: false,
		horizontalRule: false,
		strike: false,
		trailingNode: false,
		underline: false,
		link: { openOnClick: false, isAllowedUri: isHttpUrl, shouldAutoLink: isHttpUrl }
	})
];
const schema = getSchema(extensions);

/** The words, a line per block. */
export function notesText(notes: JSONContent | null): string {
	if (!notes) return '';
	const doc = schema.nodeFromJSON(notes);
	return doc.textBetween(0, doc.content.size, '\n', '\n');
}

export const sameNotes = (a: JSONContent, b: JSONContent) =>
	schema.nodeFromJSON(a).eq(schema.nodeFromJSON(b));

/** A document from outside: only known formats, at most `max` characters; undefined without text. */
export const notesSchema = (max: number) =>
	z.looseObject({ type: z.literal('doc') }).transform((value, ctx): JSONContent | undefined => {
		const refuse = (message: string) => {
			ctx.addIssue({ code: 'custom', message });
			return z.NEVER;
		};
		const field = de.meals.fields.notes;
		try {
			const doc = schema.nodeFromJSON(value);
			doc.check();
			const notes = doc.toJSON() as JSONContent;
			const text = notesText(notes);
			if (text.length > max) return refuse(t('meals.errors.tooLong', { field, max }));
			if (!hasNoNul(text)) return refuse(t('meals.errors.nul', { field }));
			return text.trim() ? notes : undefined;
		} catch {
			return refuse(de.meals.errors.notes);
		}
	});

/** The hidden input of the form: the document as JSON, or nothing. */
export const notesInputSchema = z.preprocess((value) => {
	try {
		return value ? (JSON.parse(value as string) as unknown) : undefined;
	} catch {
		return value;
	}
}, notesSchema(MEAL_LIMITS.notes).optional());

const markdown = new MarkdownManager({ extensions, markedOptions: { breaks: true } });
// What the editor has no format for stays text, with every character.
const asText = () => undefined;
markdown.instance.use({
	tokenizer: {
		blockquote: asText,
		code: asText,
		codespan: asText,
		def: asText,
		del: asText,
		fences: asText,
		hr: asText,
		html: asText,
		table: asText,
		tag: asText
	}
});

/** Reads markdown, from a meals file or the clipboard. Notes are never written as markdown. */
export function notesFromMarkdown(text: string): JSONContent {
	try {
		const doc = schema.nodeFromJSON(markdown.parse(text));
		doc.check();
		return doc.toJSON() as JSONContent;
	} catch {
		// Something Tiptap reads into an invalid document, like a task list: the plain lines.
		const lines = text.split(/\r?\n/);
		return {
			type: 'doc',
			content: lines.map((line) => ({
				type: 'paragraph',
				content: line ? [{ type: 'text', text: line }] : []
			}))
		};
	}
}

/** A heading, a list, bold, italic or a link with a text. */
const MARKDOWN = /^\s*(#{1,6}|[-*+]|\d+[.)])\s|\*\S|\]\(/m;

/**
 * Pastes plain text that is markdown with its formatting. The formatted version of the clipboard
 * comes first, except for a table: its cells would run together. False leaves the paste to the editor.
 */
export function pasteMarkdown({ state, view }: Editor, clipboard: DataTransfer | null): boolean {
	const text = clipboard?.getData('text/plain');
	const html = clipboard?.getData('text/html');
	if (!text || (html && !/<table/i.test(html))) return false;
	if (!MARKDOWN.test(text)) return !!html && view.pasteText(text);
	const { content } = state.schema.nodeFromJSON(notesFromMarkdown(text));
	view.dispatch(state.tr.replaceSelection(Slice.maxOpen(content)).scrollIntoView());
	return true;
}
