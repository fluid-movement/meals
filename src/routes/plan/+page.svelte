<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PlanBoard from '#lib/components/plan/plan-board.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { addDays, weekStart } from '#lib/date.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatDate } from '#lib/i18n/format.ts';
	import { weekDates } from '#lib/plan-view.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);
	const dates = $derived(weekDates(data.week));
	const weekHref = (monday: string) => `${resolve('/plan')}?week=${monday}`;
	const isCurrentWeek = $derived(weekStart(today.current) === data.week);
</script>

<svelte:head>
	<title>{de.plan.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.plan.title} subtitle={t('plan.weekOf', { date: formatDate(data.week) })}>
	{#snippet actions()}
		<Button href={resolve('/plan/[date]', { date: today.current })} size="touch" class="press">
			<icons.today data-icon="inline-start" aria-hidden="true" />
			{de.plan.todayView}
		</Button>
	{/snippet}
</PageHeader>

<nav class="mb-4 flex items-center justify-between gap-2" aria-label={de.plan.title}>
	<Button
		href={weekHref(addDays(data.week, -7))}
		variant="secondary"
		size="touch"
		class="press"
		aria-label={de.plan.prevWeek}
	>
		<icons.prev aria-hidden="true" class="size-5" />
	</Button>
	{#if !isCurrentWeek}
		<Button href={weekHref(weekStart(today.current))} variant="ghost" size="touch" class="press">
			{de.plan.thisWeek}
		</Button>
	{/if}
	<Button
		href={weekHref(addDays(data.week, 7))}
		variant="secondary"
		size="touch"
		class="press"
		aria-label={de.plan.nextWeek}
	>
		<icons.next aria-hidden="true" class="size-5" />
	</Button>
</nav>

<PlanBoard
	{dates}
	items={data.items}
	meals={data.meals}
	cooks={data.cooks}
	requests={data.requests}
	suggestions={data.suggestions}
	today={today.current}
	actionPrefix="?week={data.week}&"
	variant="week"
/>
