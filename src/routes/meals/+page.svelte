<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import LikeButton from '#lib/components/meals/like-button.svelte';
	import RequestButton from '#lib/components/meals/request-button.svelte';
	import MealListItem from '#lib/components/meals/meal-list-item.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const restoreEnhance = fromAction(enhance, () => () => {
		return async ({ result, update }) => {
			if (result.type === 'success') toast.success(de.meals.restored);
			else if (result.type === 'failure') toast.error(de.meals.notFound);
			await update();
		};
	});
</script>

<svelte:head>
	<title>{data.archived ? de.meals.archiveTitle : de.meals.title} · {de.app.name}</title>
</svelte:head>

<PageHeader
	title={data.archived ? de.meals.archiveTitle : de.meals.title}
	subtitle={data.archived ? de.meals.archiveSubtitle : de.meals.subtitle}
>
	{#snippet actions()}
		{#if !data.archived}
			<Button href={resolve('/meals/new')} class="press h-11 rounded-full px-4 text-base">
				<icons.add data-icon="inline-start" aria-hidden="true" />
				{de.meals.newShort}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<form method="GET" role="search" class="mb-4 flex gap-2">
	{#if data.archived}<input type="hidden" name="archived" value="1" />{/if}
	<label for="meal-filter" class="sr-only">{de.meals.filterLabel}</label>
	<Input
		id="meal-filter"
		name="q"
		type="search"
		value={data.query}
		placeholder={data.meals.length > 0 || data.query ? de.meals.filterPlaceholder : ''}
		autocomplete="off"
		class="h-12 min-w-0 flex-1 text-base"
	/>
	<Button type="submit" variant="secondary" class="press h-12 shrink-0 rounded-full px-5 text-base">
		{de.meals.filterSubmit}
	</Button>
</form>

{#if data.meals.length === 0}
	{#if data.query}
		<EmptyState
			icon={icons.search}
			title={de.meals.emptyFilterTitle}
			text={t('meals.emptyFilterText', { query: data.query })}
		/>
	{:else if data.archived}
		<EmptyState
			icon={icons.archive}
			title={de.meals.emptyArchiveTitle}
			text={de.meals.emptyArchiveText}
		/>
	{:else}
		<EmptyState icon={icons.meal} title={de.meals.emptyTitle} text={de.meals.emptyText}>
			<Button href={resolve('/meals/new')} class="press h-11 rounded-full px-6 text-base">
				{de.meals.new}
			</Button>
		</EmptyState>
	{/if}
{:else}
	<ul class="flex flex-col gap-3">
		{#each data.meals as meal (meal.id)}
			<li class="flex items-stretch gap-2">
				<MealListItem {meal} />
				<LikeButton
					mealId={meal.id}
					liked={meal.liked}
					class="h-full min-h-12"
					action={`?${data.archived ? 'archived=1&' : ''}/toggleLike`}
				/>
				{#if !data.archived}
					<RequestButton mealId={meal.id} class="h-full" />
				{/if}
				{#if data.archived}
					<form method="POST" action="?archived=1&/restore" class="flex" {@attach restoreEnhance}>
						<input type="hidden" name="id" value={meal.id} />
						<Button
							type="submit"
							variant="secondary"
							class="press h-full min-h-12 rounded-full px-4 text-base"
						>
							<icons.restore aria-hidden="true" class="size-5" />
							<span class="sr-only sm:not-sr-only">{de.meals.restore}</span>
						</Button>
					</form>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<div class="mt-8 flex justify-center">
	<Button
		href={data.archived ? resolve('/meals') : `${resolve('/meals')}?archived=1`}
		variant="ghost"
		class="press h-11 rounded-full px-5 text-base text-muted-foreground"
	>
		{#if data.archived}
			{de.meals.showActive}
		{:else}
			<icons.archive data-icon="inline-start" aria-hidden="true" />
			{de.meals.showArchive}
		{/if}
	</Button>
</div>
