// Pure plan view helpers shared by server loads and the planner UI (client-safe, no DB).
import { addDays, daysBetween, weekStart } from '#lib/date.ts';

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type PlanSlot = (typeof SLOTS)[number];

/** Slots that stay out of the collapsed phone view until used or toggled on. */
export const OPTIONAL_SLOTS: readonly PlanSlot[] = ['breakfast', 'snack'];

/** The plan grows by this many days at a time. */
export const PLAN_STEP = 7;
/** The longest plan, twelve weeks; later days open from the day page. */
export const MAX_PLAN_DAYS = 12 * PLAN_STEP;

const wholeSteps = (days: number) =>
	Math.min(Math.max(Math.ceil(days / PLAN_STEP), 1) * PLAN_STEP, MAX_PLAN_DAYS);

/** The number of days to show for a ?days= value: whole steps, one step by default. */
export function resolvePlanDays(param: string | null): number {
	return param && /^\d{1,4}$/.test(param) ? wholeSteps(Number(param)) : PLAN_STEP;
}

/** The number of days a plan starting `today` needs to include `date`. */
export function planDaysUntil(date: string, today: string): number {
	return wholeSteps(daysBetween(today, date) + 1);
}

/**
 * The loaded days (`days` from `loadedFrom`) that are not over yet. An open or saved page can be
 * older than the device's `today`; when all of its days are over it still shows them, because
 * nothing is known about later ones.
 */
export function planDates(loadedFrom: string, days: number, today: string): string[] {
	const loaded = Array.from({ length: days }, (_, i) => addDays(loadedFrom, i));
	const current = loaded.filter((date) => date >= today);
	return current.length > 0 ? current : loaded;
}

/** Where a week begins after today's: 1 for the next Monday, 2 for the one after, otherwise null. */
export function weekBreak(date: string, today: string): number | null {
	if (date <= today || weekStart(date) !== date) return null;
	return daysBetween(weekStart(today), date) / 7;
}

/**
 * The collapsed (phone) day: slots with items are shown in full; the add row offers the empty
 * slots, where breakfast and snack only appear once the day's extras are toggled on.
 * `canToggle` is false when there is no hidden optional slot left to reveal.
 */
export function collapsedDay(filled: ReadonlySet<PlanSlot>, extrasOn: boolean) {
	const shown = SLOTS.filter((s) => filled.has(s));
	const hiddenExtras = OPTIONAL_SLOTS.filter((s) => !filled.has(s));
	const addable = SLOTS.filter((s) => !filled.has(s) && (extrasOn || !OPTIONAL_SLOTS.includes(s)));
	return { shown, addable, canToggle: hiddenExtras.length > 0 };
}
