import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MealThumb from './meal-thumb.svelte';

// Port 1 refuses the connection: a picture that does not load, without leaving this machine.
const broken = 'https://127.0.0.1:1/broken.png';

describe('MealThumb', () => {
	it('shows the placeholder for a picture that does not load, and tries a new address', async () => {
		const { container, rerender } = await render(MealThumb, { image: broken });
		const placeholder = () => container.querySelector('span[aria-hidden="true"]');

		await expect.poll(placeholder).not.toBeNull();
		expect(container.querySelector('img')).toBeNull();

		await rerender({ image: `${broken}?v=2` });
		await expect.poll(() => container.querySelector('img')).not.toBeNull();
	});

	it('shows no picture from an http address', async () => {
		const { container } = await render(MealThumb, { image: 'http://127.0.0.1:1/a.png' });
		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('span[aria-hidden="true"]')).not.toBeNull();
	});
});
