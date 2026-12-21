import { CliError } from './commands';

export type LineEnd = 'enter' | 'interrupt' | 'eof';
export type LineState = { buffer: string; done?: LineEnd };

// Escape sequences (arrow keys, bracketed-paste markers) carry no password characters.
// eslint-disable-next-line no-control-regex
const ESCAPE_SEQUENCE = /\x1b(\[[0-?]*[ -/]*[@-~]|O.|.)?/g;

/**
 * Applies one chunk of raw terminal input to the hidden line being typed.
 * Enter ends the line, Ctrl-C interrupts, Ctrl-D on an empty line is end of input,
 * Backspace removes the last character. Other control characters are ignored.
 * Input after the end of the line is dropped.
 */
export function editLine(buffer: string, chunk: string): LineState {
	let chars = Array.from(buffer);
	for (const ch of chunk.replace(ESCAPE_SEQUENCE, '')) {
		if (ch === '\r' || ch === '\n') return { buffer: chars.join(''), done: 'enter' };
		if (ch === '\x03') return { buffer: '', done: 'interrupt' };
		if (ch === '\x04') {
			if (chars.length === 0) return { buffer: '', done: 'eof' };
			continue;
		}
		if (ch === '\x7f' || ch === '\b') {
			chars = chars.slice(0, -1);
			continue;
		}
		if (ch < ' ') continue;
		chars.push(ch);
	}
	return { buffer: chars.join('') };
}

/** Thrown when the user presses Ctrl-C at a prompt; the CLI exits with code 130. */
export class InterruptedError extends Error {
	constructor() {
		super('Interrupted.');
	}
}

type TtyInput = NodeJS.ReadableStream & { isRaw?: boolean; setRawMode(mode: boolean): unknown };

/**
 * Prompts on `output` and reads one line from a TTY in raw mode without echo.
 * The terminal mode is restored on every exit path.
 */
export function readHiddenLine(
	prompt: string,
	input: TtyInput = process.stdin,
	output: NodeJS.WritableStream = process.stderr
): Promise<string> {
	return new Promise((resolveLine, reject) => {
		const wasRaw = input.isRaw ?? false;
		let buffer = '';
		const restore = () => input.setRawMode(wasRaw);
		const finish = (error?: Error) => {
			input.off('data', onData);
			input.off('end', onEnd);
			process.off('exit', restore);
			restore();
			input.pause();
			output.write('\n');
			if (error) reject(error);
			else resolveLine(buffer);
		};
		const onData = (chunk: string | Buffer) => {
			const next = editLine(buffer, chunk.toString());
			buffer = next.buffer;
			if (next.done === 'enter') finish();
			else if (next.done === 'interrupt') finish(new InterruptedError());
			else if (next.done === 'eof') finish(new CliError('No input received.'));
		};
		const onEnd = () => finish(new CliError('No input received.'));

		output.write(prompt);
		process.on('exit', restore);
		input.setEncoding('utf8');
		input.setRawMode(true);
		input.on('data', onData);
		input.on('end', onEnd);
		input.resume();
	});
}
