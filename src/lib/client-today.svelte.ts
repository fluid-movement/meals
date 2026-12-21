// "Today" as the client sees it: starts with the server's value (tz cookie) and switches to the
// device's own date once the layout has mounted. The layout refreshes it on focus, so a page
// served from the service worker cache, or left open past midnight, still highlights the right day.
import { isValidTimeZone, today } from '#lib/date.ts';

const device = $state<{ today: string | null }>({ today: null });

/** Re-derives today from the device clock and zone. Called by the root layout only. */
export function refreshDeviceToday(): void {
	const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	if (isValidTimeZone(zone)) device.today = today(zone);
}

export function clientToday(serverToday: () => string) {
	return {
		get current() {
			return device.today ?? serverToday();
		}
	};
}
