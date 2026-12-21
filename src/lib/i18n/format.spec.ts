import { afterEach, describe, expect, it } from 'vitest';
import { formatTimestamp } from './format';

describe('formatTimestamp', () => {
	const original = process.env.TZ;
	afterEach(() => {
		if (original === undefined) delete process.env.TZ;
		else process.env.TZ = original;
	});

	// 23:30 UTC is already the next day in Berlin; the runtime zone must not matter.
	it.each(['UTC', 'Pacific/Kiritimati'])('uses the given zone, not the runtime zone (%s)', (tz) => {
		process.env.TZ = tz;
		expect(formatTimestamp(new Date('2026-12-21T23:30:00Z'), 'Europe/Berlin')).toBe('22.12.2026');
	});

	it('follows the zone it is given', () => {
		expect(formatTimestamp(new Date('2026-12-21T23:30:00Z'), 'America/Los_Angeles')).toBe(
			'21.12.2026'
		);
	});
});
