<script lang="ts">
	import { resolve } from '$app/paths';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import MealListItem from '#lib/components/meals/meal-list-item.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const s = de.sources;
</script>

<svelte:head>
	<title>{data.website.host} · {de.app.name}</title>
</svelte:head>

<PageHeader title={data.website.host} backHref={resolve('/sources')} />

{#if data.meals.length === 0}
	<EmptyState icon={icons.website} title={s.websiteEmptyTitle} text={s.websiteEmptyText} />
{:else}
	<p class="mb-3 text-sm text-muted-foreground">
		{data.meals.length === 1 ? s.mealCountOne : t('sources.mealCount', { n: data.meals.length })}
	</p>
	<ul class="flex flex-col gap-3">
		{#each data.meals as meal (meal.id)}
			<li class="flex"><MealListItem {meal} /></li>
		{/each}
	</ul>
{/if}
