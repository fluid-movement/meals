// The setup of the notes editor: Tiptap with exactly the formats of `parseNotes`, and the markdown
// it stores. Import it lazily: it brings the whole editor.
import {
	getSchema,
	type AnyExtension,
	type Editor,
	type CommandProps,
	type JSONContent,
	type MarkdownParseHelpers,
	type MarkdownRendererHelpers,
	type MarkdownToken,
	type RenderContext
} from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { Slice, type Node } from '@tiptap/pm/model';
import { Plugin, type Transaction } from '@tiptap/pm/state';
import { StarterKit } from '@tiptap/starter-kit';
import type { Token } from 'marked';
import { childrenOf, encodeAddress, isHttpUrl, markdownOptions, parseNotes } from './notes.ts';

/** What would make a block at the start of a line: `#`, `-`, `+`, `1.`, a table or an underline. */
const BLOCK_START = /^(?:#(?=#*(?:\s|$))|[-+](?=[\s-]|$)|=(?=[=\s]*$)|\||:(?=-))/;

/** The lines of a paragraph, kept from becoming a heading, a list or a table when read again. */
const asPlainLines = (text: string) =>
	text
		.split('\n')
		.map((line) =>
			line
				// Tiptap writes the first space before a bold word as an entity.
				.replace(/^(?:&#(?:9|32);|\s)+/, '')
				.trimEnd()
				.replace(BLOCK_START, '\\$&')
				.replace(/^(\d+)(?=[.)](?:\s|$))/, '$1\\')
		)
		.join('\n');

/** Where the line breaks between two positions are. */
function breaksIn(doc: Node, from: number, to: number): number[] {
	const breaks: number[] = [];
	doc.nodesBetween(from, to, (node, pos) => {
		if (node.type.name === 'hardBreak') breaks.push(pos);
	});
	return breaks;
}

/** Turns line breaks into the ends of blocks; the cursor stays in its line. */
function splitAt(tr: Transaction, breaks: number[], after?: Parameters<Transaction['split']>[2]) {
	for (const pos of breaks.reverse()) tr.split(pos + 1, 1, after).delete(pos, pos + 1);
}

/** Makes the selected lines blocks of their own. */
function splitLines({ tr }: CommandProps) {
	const { from, to, $from, $to } = tr.selection;
	const breaks = breaksIn(tr.doc, $from.start(), $to.end());
	const first = Math.max(0, breaks.filter((pos) => pos < from).length - 1);
	const last = breaks.filter((pos) => pos < to).length;
	splitAt(tr, breaks.slice(first, last + 1));
	return true;
}

/** Where the markdown of Tiptap's own extensions does not come back as it was typed. */
const overrides: Record<string, object> = {
	paragraph: {
		renderMarkdown: (node: JSONContent, h: MarkdownRendererHelpers, context: RenderContext) => {
			// A paragraph starts with text, and a blank line would end a list item.
			const lines = asPlainLines(h.renderChildren(node.content ?? [])).replace(/^\n+/, '');
			return context.parentType === 'listItem' ? lines.replace(/\n+/g, '\n') : lines;
		}
	},
	// Overlapping marks would be written as HTML.
	bold: { markdownOptions: {} },
	italic: { markdownOptions: {} },
	heading: {
		addCommands: () => ({
			toggleHeading:
				(attributes: { level: number }) =>
				({ chain }: CommandProps) =>
					chain().command(splitLines).toggleNode('heading', 'paragraph', attributes).run()
		}),
		// Markdown has no line breaks in headings, wherever they come from: what follows is text.
		addProseMirrorPlugins: () => [
			new Plugin({
				appendTransaction: (_, __, { doc, tr, schema }) => {
					const breaks: number[] = [];
					doc.descendants((node, pos) => {
						if (node.type.name === 'heading') {
							breaks.push(...breaksIn(doc, pos, pos + node.nodeSize));
						}
					});
					splitAt(tr, breaks, [{ type: schema.nodes.paragraph }]);
					return tr.docChanged ? tr : null;
				}
			})
		]
	},
	listItem: {
		// No headings, as in `parseNotes`: the button lifts the line out of the list.
		content: 'paragraph (paragraph | list)*',
		// Tiptap does not indent the further lines of an item, and marked then reads some as headings.
		renderMarkdown: (node: JSONContent, h: MarkdownRendererHelpers, context: RenderContext) => {
			const { start = 1 } = (context.meta?.parentAttrs ?? {}) as { start?: number };
			const marker = context.parentType === 'orderedList' ? `${start + context.index}. ` : '- ';
			const [first, ...others] = node.content ?? [];
			let item = h.renderChildren([first]);
			for (const other of others) {
				item += (other.type === 'paragraph' ? '\n\n' : '\n') + h.renderChildren([other]);
			}
			return marker + item.replace(/\n(?!\n|$)/g, '\n' + ' '.repeat(marker.length));
		}
	},
	// Tiptap's own reader also takes "a." and "iv." for lists. Without it the list comes from marked,
	// and its items are read like those of a bullet list.
	orderedList: {
		markdownTokenizer: null,
		parseMarkdown: (token: MarkdownToken, h: MarkdownParseHelpers) =>
			token.ordered
				? {
						type: 'orderedList',
						attrs: { start: Number(token.start) },
						content: h.parseChildren(token.items ?? [])
					}
				: []
	},
	link: {
		renderMarkdown: (node: JSONContent, h: MarkdownRendererHelpers) => {
			const href = String(node.attrs?.href ?? '');
			const text = h.renderChildren(node.content ?? []);
			if (!isHttpUrl(href)) return text;
			return `[${text}](${encodeAddress(href)})`;
		}
	}
};

const Formats = StarterKit.extend({
	addExtensions() {
		return ((this.parent?.() ?? []) as AnyExtension[]).map((extension) =>
			extension.name in overrides ? extension.extend(overrides[extension.name]) : extension
		);
	}
});

export const extensions = [
	Formats.configure({
		blockquote: false,
		code: false,
		codeBlock: false,
		dropcursor: false,
		gapcursor: false,
		horizontalRule: false,
		strike: false,
		trailingNode: false,
		underline: false,
		link: { openOnClick: false, isAllowedUri: isHttpUrl, shouldAutoLink: isHttpUrl }
	})
];
const schema = getSchema(extensions);
const markdown = new MarkdownManager({ extensions, markedOptions: markdownOptions });

const TYPED: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '\\<',
	'&gt;': '\\>'
};

/** Tiptap writes `&`, `<` and `>` as entities; the notes hold them as typed, escaped if needed. */
const asTyped = (markdown: string) =>
	markdown
		// List items and lines without any text would be read as something else.
		.replace(/^[^\S\n]*(?:-|\d+\.)(?:&nbsp;|[^\S\n])*(?:\n|$)/gm, '')
		.replace(/(?<![^\S\n])[^\S\n]+$/gm, '')
		// What was typed as an entity stays one: `\&lt;`.
		.replace(/&amp;(#?\w+;)|&(?:amp|lt|gt);/g, (found, entity: string | undefined) =>
			entity ? `\\&${entity}` : TYPED[found]
		)
		// Inside a word an underscore formats nothing, and an address would break.
		.replace(/(?<=[^\W_])\\_(?=[^\W_])/g, '_');

/** The editor's text as it is stored. */
export const notesOf = (content: JSONContent) => asTyped(markdown.serialize(content));

type Part = Token & { text?: string; href?: string; depth?: number; start?: number | '' };

/** Blocks, words, their formatting and the addresses, however the markdown spells them. */
function meaningOf(tokens: Token[]): string {
	let meaning = '';
	let last = '';
	let words = 0;
	const add = (format: string, text: string) => {
		for (const part of text.split(/(\s+)/)) {
			if (part.trim()) {
				words++;
				if (format !== last) meaning += `{${(last = format)}}`;
			}
			meaning += part;
		}
	};
	const read = (token: Part, format: string[]) => {
		const parts = childrenOf(token);
		if (token.type === 'strong' || token.type === 'em') format = [...format, token.type].sort();
		if (token.type === 'link' && isHttpUrl(token.href!)) {
			format = [...format, encodeAddress(token.href!)].sort();
		}
		const isBlock =
			['heading', 'paragraph', 'list', 'list_item'].includes(token.type) ||
			// The text of a list item without blank lines around it.
			(token.type === 'text' && parts.length > 0);
		if (!isBlock) {
			if (token.type === 'br') meaning += '\n';
			else if (parts.length) for (const part of parts) read(part, format);
			else if (token.type !== 'space') add(format.join(' '), token.text!);
			return;
		}
		const type = token.type === 'text' ? 'paragraph' : token.type;
		const [length, before] = [meaning.length, words];
		meaning += `\n<${type}${token.depth ?? token.start ?? ''}>`;
		last = '';
		for (const part of parts) read(part, format);
		// An empty list item says nothing.
		if (words === before) meaning = meaning.slice(0, length);
		last = '';
	};
	for (const token of tokens) read(token, []);
	return meaning
		.replace(/\s*\n\s*/g, '\n')
		.replace(/[^\S\n]+/g, ' ')
		.trim();
}

/** Marks the cursor while the text is read. Punctuation, so that `**Tipp:**` still ends before it. */
const CURSOR = '\u2e4e';

/**
 * The content for the editor, and where the `cursor` of the plain text is in it. Null when the
 * editor would not give back the same content: then the notes stay in the plain field.
 */
export function readNotes(
	notes: string,
	cursor: number | null = null
): { content: JSONContent; cursor: number | 'end' | null } | null {
	const read = readAt(notes, cursor);
	if (read || cursor === null) return read;
	// The cursor was inside the markdown itself, like the address of a link.
	const untouched = readAt(notes, null);
	return untouched && { ...untouched, cursor: 'end' };
}

function readAt(notes: string, cursor: number | null) {
	const original = parseNotes(notes);
	if (!original) return null;
	let text = notes.replace(/\r\n?/g, '\n');
	if (cursor !== null) text = text.slice(0, cursor) + CURSOR + text.slice(cursor);
	try {
		const { content: blocks } = markdown.parse(text);
		let doc = schema.nodeFromJSON({
			type: 'doc',
			content: blocks?.length ? blocks : [{ type: 'paragraph' }]
		});
		let position = -1;
		if (cursor !== null) {
			doc.descendants((node, at) => {
				const index = node.text?.indexOf(CURSOR) ?? -1;
				if (index >= 0 && position < 0) position = at + index;
			});
			if (position < 0) return null;
			doc = doc.replace(position, position + 1, Slice.empty);
		}
		doc.check();
		const content = doc.toJSON() as JSONContent;
		const read = parseNotes(notesOf(content));
		if (!read || meaningOf(read) !== meaningOf(original)) return null;
		return { content, cursor: cursor === null ? null : position };
	} catch {
		return null; // not a document the editor allows
	}
}

const isFormatted = (token: Token): boolean =>
	['heading', 'list', 'strong', 'em'].includes(token.type) ||
	// A bare address is left to the editor, which can also put it on the selected text.
	(token.type === 'link' && token.raw !== token.text) ||
	childrenOf(token).some(isFormatted);

/** Its cells and lines would run into each other. */
const holdsTable = (html: string) =>
	new DOMParser().parseFromString(html, 'text/html').querySelector('table, pre') !== null;

/**
 * Pastes plain text that is markdown as formatting. The formatted version of the clipboard comes
 * first, unless it holds a table. False leaves the paste to the editor.
 */
export function pasteNotes({ state, view }: Editor, clipboard: DataTransfer | null): boolean {
	const text = clipboard?.getData('text/plain');
	const html = clipboard?.getData('text/html');
	if (!text || (html && !holdsTable(html))) return false;
	const read = parseNotes(text)?.some(isFormatted) && readNotes(text);
	if (read) {
		const { content } = schema.nodeFromJSON(read.content);
		// The editor has a schema of its own.
		const slice = Slice.fromJSON(state.schema, Slice.maxOpen(content).toJSON());
		view.dispatch(state.tr.replaceSelection(slice).scrollIntoView());
		return true;
	}
	return !!html && view.pasteText(text);
}
