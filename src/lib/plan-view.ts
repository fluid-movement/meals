// Pure week/day view helpers shared by server loads and the planner UI (client-safe, no DB).
import { addDays, isIsoDate, weekStart } from '#lib/date.ts';

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type PlanSlot = (typeof SLOTS)[number];

/** Slots that stay out of the collapsed phone view until used or toggled on. */
export const OPTIONAL_SLOTS: readonly PlanSlot[] = ['breakfast', 'snack'];

/** The Monday to show for a ?week= value: any valid date maps to its week, otherwise today's. */
export function resolveWeek(param: string | null, today: string): string {
	return weekStart(param && isIsoDate(param) ? param : today);
}

/** The seven dates Monday..Sunday of the week starting at `monday`. */
export function weekDates(monday: string): string[] {
	return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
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
