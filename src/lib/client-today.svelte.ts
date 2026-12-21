// "Today" as the client sees it: starts with the server's value (tz cookie) and switches to the
// device's own date once mounted, so highlighting stays right offline and after midnight.
import { onMount } from 'svelte';
import { isValidTimeZone, today } from '#lib/date.ts';

export function clientToday(serverToday: () => string) {
	let local = $state<string | null>(null);
	onMount(() => {
		const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		if (isValidTimeZone(zone)) local = today(zone);
	});
	return {
		get current() {
			return local ?? serverToday();
		}
	};
}
