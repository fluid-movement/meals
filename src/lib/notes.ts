// Reads the notes of a meal: markdown with headings, lists, bold, italic and links. The meal page
// and the form both ask `parseNotes`, so they always agree on what is formatted.
import { Marked, type Token } from 'marked';
import { httpUrl, MEAL_LIMITS } from './meal-schema.ts';

/** A single line break counts, as in the notes written before there was any formatting. */
export const markdownOptions = { breaks: true };
const markdown = new Marked(markdownOptions);

const SUPPORTED = new Set([
	'space',
	'heading',
	'paragraph',
	'list',
	'list_item',
	'text',
	'escape',
	'br',
	'strong',
	'em',
	'link'
]);
/** Deeper nesting is not a recipe, and drawing it would overflow the stack. */
const MAX_DEPTH = 50;
/**
 * marked takes seconds for thousands of these. Measured at 20,000 characters: 750 take up to 65 ms,
 * 1,000 already 150 ms. A real recipe has far fewer: 750 are 187 bold words.
 */
const MAX_EMPHASIS_MARKS = 750;
/** The page would show `&amp;` where the editor shows `&`. */
const ENTITY = /&#?\w+;/;

export const isHttpUrl = (value: string) => httpUrl.safeParse(value).success;

/** Without the characters that would end the address in `[text](address)`. */
export const encodeAddress = (address: string) =>
	address.replace(/[ ()<>\\]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);

/** The parts inside a token; a list keeps them in `items`. */
export const childrenOf = (token: Token): Token[] =>
	token.type === 'list' ? (token.items as Token[]) : ((token as { tokens?: Token[] }).tokens ?? []);

function isSupported(token: Token, depth = 0): boolean {
	if (!SUPPORTED.has(token.type) || depth > MAX_DEPTH) return false;
	const children = childrenOf(token);
	// A bare mail address is a link to marked, and simply text here.
	if (token.type === 'link' && token.raw !== token.text) {
		if (token.title || !isHttpUrl(token.href as string)) return false;
	}
	if (token.type === 'text' && !children.length && ENTITY.test(token.raw)) return false;
	// The editor has no headings in lists.
	if (token.type === 'list_item' && children.some((child) => child.type === 'heading'))
		return false;
	return children.every((child) => isSupported(child, depth + 1));
}

/** The parts of the notes, or null when they use anything else and must be shown as typed. */
export function parseNotes(notes: string): Token[] | null {
	// A restored backup may hold longer notes than the form accepts.
	if (notes.length > MEAL_LIMITS.notes) return null;
	if ((notes.match(/[*_~]/g)?.length ?? 0) > MAX_EMPHASIS_MARKS) return null;
	try {
		const tokens = markdown.lexer(notes);
		return tokens.every((token) => isSupported(token)) ? tokens : null;
	} catch {
		return null; // nested too deeply for marked
	}
}
