<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PlanBoard from '#lib/components/plan/plan-board.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { addDays, relativeLabel } from '#lib/date.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { formatLongDate } from '#lib/i18n/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);
	const dayHref = (date: string) => resolve('/plan/[date]', { date });
	const navBtn = 'press h-11 rounded-full px-4 text-base';
</script>

<svelte:head>
	<title>{formatLongDate(data.date)} · {de.app.name}</title>
</svelte:head>

<PageHeader title={formatLongDate(data.date)} subtitle={relativeLabel(data.date, today.current)}>
	{#snippet actions()}
		<Button href="{resolve('/plan')}?week={data.date}" variant="secondary" class={navBtn}>
			<icons.plan data-icon="inline-start" aria-hidden="true" />
			{de.plan.weekView}
		</Button>
	{/snippet}
</PageHeader>

<nav class="mb-4 flex items-center justify-between gap-2" aria-label={de.plan.dayTitle}>
	<Button
		href={dayHref(addDays(data.date, -1))}
		variant="secondary"
		class={navBtn}
		aria-label={de.plan.prevDay}
	>
		<icons.prev aria-hidden="true" class="size-5" />
	</Button>
	{#if data.date !== today.current}
		<Button href={dayHref(today.current)} variant="ghost" class={navBtn}>
			<icons.today data-icon="inline-start" aria-hidden="true" />
			{de.plan.todayView}
		</Button>
	{/if}
	<Button
		href={dayHref(addDays(data.date, 1))}
		variant="secondary"
		class={navBtn}
		aria-label={de.plan.nextDay}
	>
		<icons.next aria-hidden="true" class="size-5" />
	</Button>
</nav>

<PlanBoard
	dates={[data.date]}
	items={data.items}
	meals={data.meals}
	cooks={data.cooks}
	requests={data.requests}
	suggestions={data.suggestions}
	today={today.current}
	actionPrefix="?"
	variant="day"
/>
