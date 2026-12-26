<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PlanBoard from '#lib/components/plan/plan-board.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { addDays } from '#lib/date.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { MAX_PLAN_DAYS, PLAN_STEP, planDates } from '#lib/plan-view.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);
	const dates = $derived(planDates(data.today, data.days, today.current));
	const moreLabel = $derived(
		[
			t('plan.moreDays', { n: PLAN_STEP }),
			...(data.later > 0 ? [t('plan.plannedLater', { n: data.later })] : [])
		].join(' · ')
	);
</script>

<svelte:head>
	<title>{de.plan.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.plan.title}>
	{#snippet actions()}
		<!-- What was eaten follows from the plan, so a past day must stay easy to correct. -->
		<Button
			href={resolve('/plan/[date]', { date: addDays(today.current, -1) })}
			variant="secondary"
		>
			<icons.history data-icon="inline-start" aria-hidden="true" />
			{de.plan.yesterday}
		</Button>
	{/snippet}
</PageHeader>

<PlanBoard
	{dates}
	items={data.items}
	meals={data.meals}
	cooks={data.cooks}
	requests={data.requests}
	suggestions={data.suggestions}
	today={today.current}
	actionPrefix="?days={data.days}&"
	variant="list"
/>

{#if data.days < MAX_PLAN_DAYS}
	<!-- The longer list replaces the shorter one in the history: back leaves the plan at once. -->
	<Button
		href="{resolve('/plan')}?days={data.days + PLAN_STEP}"
		variant="secondary"
		class="mt-4 w-full sm:mx-auto sm:flex sm:w-fit"
		data-sveltekit-reset={false}
		data-sveltekit-replacestate
	>
		<icons.expand data-icon="inline-start" aria-hidden="true" />
		{moreLabel}
	</Button>
{/if}
