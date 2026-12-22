<script lang="ts">
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { planForm } from '#lib/components/plan/plan-form.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatDayShort, formatTimestamp } from '#lib/i18n/format.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import { undoToast } from '#lib/undo-toast.ts';
	import type { RemovedRequest } from '#lib/server/requests.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);

	let assignOpen = $state(false);
	let assignId = $state<string | null>(null);
	const assigning = $derived(data.requests.find((r) => r.id === assignId) ?? null);

	let busy = $state(false);

	/** Removal happens at once; the toast's "Rückgängig" posts the removed values back. */
	function removed(data: Record<string, unknown> | undefined, action: URL, name: string) {
		const gone = data?.removed as RemovedRequest | undefined;
		if (!gone) return;
		const restoreUrl = action.href.replace(/\/remove$/, '/restore');
		undoToast(t('requests.removed', { name }), restoreUrl, {
			meal_id: gone.meal_id,
			requested_at: gone.requested_at.toISOString(),
			requested_by: gone.requested_by ?? '',
			note: gone.note ?? ''
		});
	}
</script>

<svelte:head>
	<title>{de.requests.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.requests.title} subtitle={de.requests.subtitle} />

{#if data.requests.length === 0}
	<EmptyState icon={icons.wish} title={de.requests.emptyTitle} text={de.requests.emptyText}>
		<Button href={resolve('/meals')} size="touch" class="press">
			{de.requests.toMeals}
		</Button>
	</EmptyState>
{:else}
	<ul class="flex flex-col gap-3">
		{#each data.requests as r (r.id)}
			<li class="flex flex-col gap-3 card-surface">
				<div class="flex items-center gap-3">
					{#if isHttpsUrl(r.meal.image)}
						<img
							src={r.meal.image}
							alt=""
							loading="lazy"
							referrerpolicy="no-referrer"
							class="size-12 shrink-0 rounded-card-inner object-cover"
						/>
					{:else}
						<span
							aria-hidden="true"
							class="flex size-12 shrink-0 items-center justify-center rounded-card-inner bg-accent text-accent-foreground"
						>
							<icons.meal aria-hidden="true" class="size-6 shrink-0" />
						</span>
					{/if}
					<div class="flex min-w-0 flex-col">
						<a
							href={resolve('/meals/[id]', { id: r.meal.id })}
							class="flex min-h-11 min-w-0 items-center font-display text-lg font-semibold hover:underline"
						>
							<span class="min-w-0">{r.meal.name}</span>
						</a>
						<span class="text-sm text-muted-foreground">
							{r.requested_by_name
								? t('requests.by', { name: r.requested_by_name })
								: de.requests.byUnknown}
							· {formatTimestamp(r.requested_at, data.appTimeZone)}
						</span>
						{#if r.planned_date}
							<Badge variant="accent" size="lg" class="mt-1 py-0.5 font-normal">
								<icons.scheduled aria-hidden="true" />
								{t('requests.plannedOn', { day: formatDayShort(r.planned_date) })}
							</Badge>
						{/if}
					</div>
				</div>
				{#if r.note}
					<p class="rounded-card-inner bg-muted px-3 py-2">{r.note}</p>
				{/if}
				<div class="flex gap-2">
					<Button
						type="button"
						size="touch"
						class="press flex-1"
						onclick={() => {
							assignId = r.id;
							assignOpen = true;
						}}
					>
						<icons.schedule data-icon="inline-start" aria-hidden="true" />
						{de.requests.assign}
					</Button>
					<form
						method="POST"
						action="?/remove"
						class="flex"
						{@attach planForm({
							onbusy: (b) => (busy = b),
							onsuccess: (data, action) => removed(data, action, r.meal.name)
						})}
					>
						<input type="hidden" name="id" value={r.id} />
						<Button
							type="submit"
							variant="secondary"
							disabled={busy}
							size="touch"
							class="press"
							aria-label={de.requests.remove}
						>
							<icons.delete aria-hidden="true" class="size-5" />
						</Button>
					</form>
				</div>
			</li>
		{/each}
	</ul>
{/if}

{#if assigning}
	<AssignSheet
		bind:open={assignOpen}
		title={de.requests.assignTitle}
		description={assigning.meal.name}
		submitLabel={de.requests.assign}
		action="?/assign"
		fields={{ id: assigning.id }}
		today={today.current}
		cooks={data.cooks}
		success={de.requests.assigned}
	/>
{/if}
