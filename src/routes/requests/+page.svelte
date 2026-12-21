<script lang="ts">
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { planForm } from '#lib/components/plan/plan-form.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatDayShort } from '#lib/i18n/format.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);
	const requestedFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' });

	let assignOpen = $state(false);
	let assignId = $state<string | null>(null);
	const assigning = $derived(data.requests.find((r) => r.id === assignId) ?? null);

	let busy = $state(false);
</script>

<svelte:head>
	<title>{de.requests.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.requests.title} subtitle={de.requests.subtitle} />

{#if data.requests.length === 0}
	<EmptyState icon={icons.wish} title={de.requests.emptyTitle} text={de.requests.emptyText}>
		<Button href={resolve('/meals')} class="press h-11 rounded-full px-6 text-base">
			{de.requests.toMeals}
		</Button>
	</EmptyState>
{:else}
	<ul class="flex flex-col gap-3">
		{#each data.requests as r (r.id)}
			<li class="flex flex-col gap-3 rounded-3xl border bg-card p-3">
				<div class="flex items-center gap-3">
					{#if isHttpsUrl(r.meal.image)}
						<img
							src={r.meal.image}
							alt=""
							loading="lazy"
							referrerpolicy="no-referrer"
							class="size-12 shrink-0 rounded-2xl object-cover"
						/>
					{:else}
						<span
							aria-hidden="true"
							class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground"
						>
							<icons.meal aria-hidden="true" class="size-6 shrink-0" />
						</span>
					{/if}
					<div class="flex min-w-0 flex-col">
						<a
							href={resolve('/meals/[id]', { id: r.meal.id })}
							class="truncate font-display text-lg font-semibold hover:underline"
						>
							{r.meal.name}
						</a>
						<span class="text-sm text-muted-foreground">
							{r.requested_by_name
								? t('requests.by', { name: r.requested_by_name })
								: de.requests.byUnknown}
							· {requestedFmt.format(r.requested_at)}
						</span>
						{#if r.planned_date}
							<span
								class="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-0.5 text-sm text-accent-foreground"
							>
								<icons.scheduled aria-hidden="true" class="size-4 shrink-0" />
								{t('requests.plannedOn', { day: formatDayShort(r.planned_date) })}
							</span>
						{/if}
					</div>
				</div>
				{#if r.note}
					<p class="rounded-2xl bg-muted px-3 py-2 break-words">{r.note}</p>
				{/if}
				<div class="flex gap-2">
					<Button
						type="button"
						class="press h-11 flex-1 rounded-full text-base"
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
						{@attach planForm({ success: de.requests.removed, onbusy: (b) => (busy = b) })}
					>
						<input type="hidden" name="id" value={r.id} />
						<Button
							type="submit"
							variant="secondary"
							disabled={busy}
							class="press h-11 rounded-full px-4 text-base"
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
