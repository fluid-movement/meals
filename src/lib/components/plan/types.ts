import type { PlanSlot } from '#lib/plan-view.ts';

/** A planned item as the planner pages receive it (mirrors PlannedItemView in plan.ts). */
export type PlanItem = {
	id: string;
	date: string;
	slot: PlanSlot;
	sort_order: number;
	note: string | null;
	cook_user_id: string | null;
	cook_name: string | null;
	meal: { id: string; name: string; image: string | null; archived_at: Date | null };
};

export type PlanCook = { id: string; name: string };
export type PlanMeal = { id: string; name: string; image: string | null };
