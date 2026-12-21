<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import RequestButton from '#lib/components/meals/request-button.svelte';
	import LikeButton from '#lib/components/meals/like-button.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import SlotIcon from '#lib/components/plan/slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { relativeLabel } from '#lib/date.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const meal = $derived(data.meal);
	const effort = $derived(
		meal.effort === 1 || meal.effort === 2 || meal.effort === 3 ? meal.effort : null
	);

	const dateFormat = new Intl.DateTimeFormat('de-DE', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const formatDate = (iso: string) => dateFormat.format(new Date(`${iso}T00:00:00Z`));

	let archiveOpen = $state(false);
	let busy = $state(false);

	const actionEnhance = (message: string) =>
		fromAction(enhance, () => () => {
			busy = true;
			return async ({ result, update }) => {
				if (result.type === 'redirect') toast.success(message);
				if (result.type === 'error') toast.error(de.meals.notFound);
				archiveOpen = false;
				busy = false;
				await update();
			};
		});

	/** Host name for the link label, so long recipe URLs stay readable on a phone. */
	function linkLabel(url: string): string {
		try {
			return new URL(url).host.replace(/^www\./, '');
		} catch {
			return url;
		}
	}
</script>

<svelte:head>
	<title>{meal.name} · {de.app.name}</title>
</svelte:head>

<div class="mb-4">
	<Button
		href={resolve('/meals')}
		variant="ghost"
		class="press -ml-3 h-11 rounded-full px-3 text-base text-muted-foreground"
	>
		<icons.back data-icon="inline-start" aria-hidden="true" />
		{de.common.back}
	</Button>
</div>

<PageHeader title={meal.name}>
	{#snippet actions()}
		<LikeButton mealId={meal.id} liked={meal.liked} />
	{/snippet}
</PageHeader>

{#if meal.archived_at}
	<div
		role="status"
		class="mb-4 flex flex-col gap-3 rounded-3xl border-2 border-dashed bg-muted p-4 sm:flex-row sm:items-center sm:justify-between"
	>
		<p class="flex items-center gap-2">
			<icons.archive aria-hidden="true" class="size-5 shrink-0" />{de.meals.archivedNotice}
		</p>
		<form method="POST" action="?/restore" {@attach actionEnhance(de.meals.restored)}>
			<Button
				type="submit"
				variant="secondary"
				disabled={busy}
				class="press h-11 w-full rounded-full px-5 text-base sm:w-auto"
			>
				<icons.restore data-icon="inline-start" aria-hidden="true" />
				{de.meals.restore}
			</Button>
		</form>
	</div>
{/if}

<div class="flex flex-col gap-4">
	{#if !meal.archived_at}
		<RequestButton mealId={meal.id} withNote />
	{/if}

	{#if isHttpsUrl(meal.image)}
		<img
			src={meal.image}
			alt={meal.name}
			referrerpolicy="no-referrer"
			class="aspect-video w-full rounded-3xl object-cover"
		/>
	{/if}

	{#if effort || meal.prep_minutes !== null || meal.cook_minutes !== null || meal.servings !== null}
		<ul class="flex flex-wrap gap-2">
			{#if effort}
				<li
					class="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground"
				>
					<EffortIndicator level={effort} decorative />
					{de.meals.effort[effort]}
				</li>
			{/if}
			{#if meal.prep_minutes !== null}
				<li
					class="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
				>
					<icons.time aria-hidden="true" class="size-4 shrink-0" />
					{t('meals.detail.prep', { n: meal.prep_minutes })}
				</li>
			{/if}
			{#if meal.cook_minutes !== null}
				<li
					class="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
				>
					<icons.cook aria-hidden="true" class="size-4 shrink-0" />
					{t('meals.detail.cook', { n: meal.cook_minutes })}
				</li>
			{/if}
			{#if meal.servings !== null}
				<li
					class="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
				>
					<icons.servings aria-hidden="true" class="size-4 shrink-0" />
					{t('meals.detail.servings', { n: meal.servings })}
				</li>
			{/if}
		</ul>
	{/if}

	{#if meal.urls.length > 0 || meal.book_title || meal.book_page}
		<Card.Root class="rounded-3xl">
			<Card.Header>
				<Card.Title class="flex items-center gap-2 font-display text-lg">
					<icons.book aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.meals.detail
						.source}
				</Card.Title>
			</Card.Header>
			<Card.Content class="flex flex-col gap-2">
				{#if meal.book_title || meal.book_page}
					<p class="flex items-center gap-2 break-words">
						<icons.book aria-hidden="true" class="size-4 shrink-0" />
						{#if meal.book_title && meal.book_page}
							{t('meals.detail.book', { title: meal.book_title, page: meal.book_page })}
						{:else if meal.book_title}
							{meal.book_title}
						{:else}
							{t('meals.detail.page', { page: meal.book_page ?? '' })}
						{/if}
					</p>
				{/if}
				{#each meal.urls as link (link.id)}
					<!-- External recipe link: resolve() is only for app routes. -->
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href={link.url}
						target="_blank"
						rel="noopener noreferrer"
						class="flex min-h-11 min-w-0 items-center gap-2 font-medium text-primary underline underline-offset-4"
					>
						<icons.link aria-hidden="true" class="size-4 shrink-0" />
						<span class="truncate">{linkLabel(link.url)}</span>
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{/each}
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root class="rounded-3xl">
		<Card.Header>
			<Card.Title class="flex items-center gap-2 font-display text-lg">
				<icons.history aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.meals.history
					.title}
			</Card.Title>
			{#if data.lastEaten}
				<p class="flex flex-wrap gap-2 text-sm">
					<span class="rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground">
						{t('meals.history.lastBadge', { when: relativeLabel(data.lastEaten, data.today) })}
					</span>
					<span class="rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
						{t('meals.history.times', { n: data.timesEaten })}
					</span>
				</p>
			{/if}
		</Card.Header>
		<Card.Content>
			{#if data.history.length === 0}
				<p class="text-muted-foreground">{de.meals.history.empty}</p>
			{:else}
				<ul class="flex flex-col gap-2">
					{#each data.history as entry (entry.id)}
						<li class="flex flex-col">
							<span class="flex items-center gap-1.5 font-medium">
								{formatDate(entry.date)} ·
								<SlotIcon of={entry.slot} />
								{de.plan.slots[entry.slot]}
							</span>
							{#if entry.note}
								<span class="text-sm break-words text-muted-foreground">{entry.note}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</Card.Content>
	</Card.Root>

	{#if meal.notes}
		<Card.Root class="rounded-3xl">
			<Card.Header>
				<Card.Title class="flex items-center gap-2 font-display text-lg">
					<icons.note aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.meals.detail
						.notes}
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<p class="break-words whitespace-pre-line">{meal.notes}</p>
			</Card.Content>
		</Card.Root>
	{/if}

	<div class="mt-2 flex flex-col gap-2 sm:flex-row">
		<Button
			href={resolve('/meals/[id]/edit', { id: meal.id })}
			class="press h-12 rounded-full px-6 text-base"
		>
			<icons.edit data-icon="inline-start" aria-hidden="true" />
			{de.common.edit}
		</Button>
		{#if !meal.archived_at}
			<Dialog.Root bind:open={archiveOpen}>
				<Dialog.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" class="press h-12 rounded-full px-6 text-base">
							<icons.archive data-icon="inline-start" aria-hidden="true" />
							{de.meals.archive}
						</Button>
					{/snippet}
				</Dialog.Trigger>
				<Dialog.Content>
					<Dialog.Header>
						<Dialog.Title class="font-display text-xl">{de.meals.archiveConfirmTitle}</Dialog.Title>
						<Dialog.Description>{de.meals.archiveConfirmText}</Dialog.Description>
					</Dialog.Header>
					<form
						method="POST"
						action="?/archive"
						class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
						{@attach actionEnhance(de.meals.archived)}
					>
						<Button
							type="button"
							variant="ghost"
							class="press h-12 rounded-full px-5 text-base"
							onclick={() => (archiveOpen = false)}
						>
							{de.common.cancel}
						</Button>
						<Button
							type="submit"
							variant="destructive"
							disabled={busy}
							class="press h-12 rounded-full px-5 text-base"
						>
							{de.meals.archive}
						</Button>
					</form>
				</Dialog.Content>
			</Dialog.Root>
		{/if}
	</div>
</div>
