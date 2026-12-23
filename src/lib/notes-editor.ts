// The setup of the notes editor: Tiptap with exactly the formats of `parseNotes`, and the markdown
// it stores. Import it lazily: it brings the whole editor.
import type { AnyExtension, Editor, JSONContent, MarkdownRendererHelpers } from '@tiptap/core';
import { Markdown } from '@tiptap/markdown';
import { Slice } from '@tiptap/pm/model';
import { StarterKit } from '@tiptap/starter-kit';
import type { Token } from 'marked';
import { childrenOf, isHttpUrl, markdownOptions, parseNotes } from './notes.ts';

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

/** Where the markdown of Tiptap's own extensions does not come back as it was typed. */
const overrides: Record<string, object> = {
	paragraph: {
		renderMarkdown: (node: JSONContent, h: MarkdownRendererHelpers) =>
			asPlainLines(h.renderChildren(node.content ?? []))
	},
	// Overlapping marks would be written as HTML.
	bold: { markdownOptions: {} },
	italic: { markdownOptions: {} },
	// Tiptap's own reader also takes "a." and "iv." for lists, marked does not.
	orderedList: { markdownTokenizer: null },
	link: {
		renderMarkdown: (node: JSONContent, h: MarkdownRendererHelpers) => {
			const href = String(node.attrs?.href ?? '');
			const text = h.renderChildren(node.content ?? []);
			if (!isHttpUrl(href)) return text;
			const address = href.replace(/[ ()<>\\]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
			return `[${text}](${address})`;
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
	}),
	Markdown.configure({ markedOptions: markdownOptions })
];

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
export const notesOf = (editor: Pick<Editor, 'getMarkdown'>) => asTyped(editor.getMarkdown());

const isFormatted = (token: Token): boolean =>
	['heading', 'list', 'strong', 'em'].includes(token.type) ||
	// A bare address is left to the editor, which can also put it on the selected text.
	(token.type === 'link' && token.raw !== token.text) ||
	childrenOf(token).some(isFormatted);

/** Pastes plain text that is markdown as formatting; false leaves the paste to the editor. */
export function pasteMarkdown(editor: Editor, clipboard: DataTransfer | null): boolean {
	const text = clipboard?.getData('text/plain');
	if (!text || clipboard?.getData('text/html') || !parseNotes(text)?.some(isFormatted))
		return false;
	const { content } = editor.schema.nodeFromJSON(editor.markdown!.parse(text));
	editor.view.dispatch(editor.state.tr.replaceSelection(Slice.maxOpen(content)).scrollIntoView());
	return true;
}
