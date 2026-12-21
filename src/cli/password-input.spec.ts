import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { editLine, InterruptedError, readHiddenLine } from './password-input';

describe('editLine', () => {
	it('collects typed characters until Enter', () => {
		let state = editLine('', 'sec');
		expect(state).toEqual({ buffer: 'sec' });
		state = editLine(state.buffer, 'ret\r');
		expect(state).toEqual({ buffer: 'secret', done: 'enter' });
		expect(editLine('pw', '\n')).toEqual({ buffer: 'pw', done: 'enter' });
	});

	it('removes the last character on Backspace, including multi-byte ones', () => {
		expect(editLine('abc', '\x7f')).toEqual({ buffer: 'ab' });
		expect(editLine('abc', '\b\b')).toEqual({ buffer: 'a' });
		expect(editLine('', '\x7f')).toEqual({ buffer: '' });
		expect(editLine('pä🍝', '\x7f')).toEqual({ buffer: 'pä' });
		expect(editLine('pä', '\x7f')).toEqual({ buffer: 'p' });
	});

	it('takes a pasted chunk with multi-byte characters and stops at the first line end', () => {
		expect(editLine('', 'Grüße 🍕 pw\r\nnext\r')).toEqual({ buffer: 'Grüße 🍕 pw', done: 'enter' });
	});

	it('interrupts on Ctrl-C and drops the buffer', () => {
		expect(editLine('secret', 'x\x03y')).toEqual({ buffer: '', done: 'interrupt' });
	});

	it('ends input on Ctrl-D only when the line is empty', () => {
		expect(editLine('', '\x04')).toEqual({ buffer: '', done: 'eof' });
		expect(editLine('ab', '\x04c')).toEqual({ buffer: 'abc' });
	});

	it('ignores escape sequences and other control characters', () => {
		expect(editLine('a', '\x1b[D\x1b[Ab\t\x1b[200~c\x1b[201~')).toEqual({ buffer: 'abc' });
	});
});

function fakeTty(initiallyRaw = false) {
	const input = Object.assign(new PassThrough(), {
		isRaw: initiallyRaw,
		modes: [] as boolean[],
		setRawMode(mode: boolean) {
			this.isRaw = mode;
			this.modes.push(mode);
			return this;
		}
	});
	const output = new PassThrough();
	return { input, output };
}

describe('readHiddenLine', () => {
	it('reads in raw mode without echo and restores the terminal', async () => {
		const { input, output } = fakeTty();
		const line = readHiddenLine('Password: ', input, output);
		input.write('pw');
		input.write('\x7fW\r');
		await expect(line).resolves.toBe('pW');
		expect(input.modes).toEqual([true, false]);
		expect(String(output.read() as Buffer)).toBe('Password: \n');
	});

	it('restores the terminal on Ctrl-C and on end of input', async () => {
		const a = fakeTty();
		const interrupted = readHiddenLine('P: ', a.input, a.output);
		a.input.write('abc\x03');
		await expect(interrupted).rejects.toBeInstanceOf(InterruptedError);
		expect(a.input.isRaw).toBe(false);

		const b = fakeTty();
		const ended = readHiddenLine('P: ', b.input, b.output);
		b.input.end();
		await expect(ended).rejects.toThrow('No input received.');
		expect(b.input.isRaw).toBe(false);
	});
});
