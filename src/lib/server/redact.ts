// What may be logged of an error. Drizzle puts the query params (session tokens, user content) into
// message and stack, and Postgres quotes values in `detail` and in data errors. Used by
// handleError and by Better Auth's logger.
import { DrizzleQueryError } from 'drizzle-orm';

export type RedactedError = {
	name?: string;
	message?: string;
	stack?: string;
	code?: string;
	constraint?: string;
	table?: string;
	column?: string;
	cause?: RedactedError;
};

const MAX_DEPTH = 5;

/** SQLSTATE classes whose messages name no values: connection, resources, rollback, schema. */
const SAFE_SQLSTATE_CLASSES = new Set(['08', '28', '3D', '40', '42', '53', '57', '58']);

/** Cuts the params off a query error message that was copied into another string. */
export function redactText(text: string): string {
	return text.includes('Failed query:') ? text.replace(/\nparams:[\s\S]*/, '') : text;
}

/**
 * The stack frames without the message, which may span lines that look like frames. If the message
 * cannot be found in the stack, nothing of the stack is kept.
 */
function frames({ stack, message }: Error): string | undefined {
	if (!stack) return undefined;
	const start = message ? stack.indexOf(message) : 0;
	if (start === -1) return undefined;
	const rest = stack.slice(start + message.length);
	return (
		rest
			.split('\n')
			.filter((line) => /^\s+at /.test(line))
			.join('\n') || undefined
	);
}

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

export function redactError(error: unknown, depth = 0): RedactedError {
	if (!(error instanceof Error)) {
		return { message: typeof error === 'string' ? redactText(error) : `(${typeof error})` };
	}
	const e = error as Error & Record<string, unknown>;
	const cause = e.cause && depth < MAX_DEPTH ? redactError(e.cause, depth + 1) : undefined;

	if (e instanceof DrizzleQueryError) {
		return { name: 'DrizzleQueryError', message: e.query, stack: frames(e), cause };
	}
	// A Postgres error (only those have a severity): no detail, and no message that may quote a value.
	if (typeof e.severity === 'string') {
		const code = text(e.code);
		const safe = !!code && SAFE_SQLSTATE_CLASSES.has(code.slice(0, 2));
		return {
			name: 'PostgresError',
			message: safe ? e.message : undefined,
			code,
			constraint: text(e.constraint),
			table: text(e.table),
			column: text(e.column),
			stack: frames(e),
			cause
		};
	}
	const message = redactText(e.message);
	const stack = message === e.message ? e.stack : frames(e);
	return { name: e.name, message, stack, code: text(e.code), cause };
}

/** Redacts anything a logger is handed: errors, strings, and objects that may contain them. */
export function redactValue(value: unknown, depth = 0): unknown {
	if (value instanceof Error) return redactError(value);
	if (typeof value === 'string') return redactText(value);
	if (!value || typeof value !== 'object') return value;
	if (depth >= MAX_DEPTH) return '[…]';
	if (Array.isArray(value)) return value.map((v) => redactValue(v, depth + 1));
	return Object.fromEntries(
		Object.entries(value).map(([key, v]) => [key, redactValue(v, depth + 1)])
	);
}
