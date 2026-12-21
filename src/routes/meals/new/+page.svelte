<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import MealFields from '#lib/components/meals/meal-fields.svelte';
	import TagPicker from '#lib/components/meals/tag-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import type { TagSuggestion } from '#lib/server/metadata-tags.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let submitting = $state(false);
	let suggestions = $state<TagSuggestion[]>([]);

	const values = $derived(form?.values ?? data.values);
	const picked = $derived(form?.picked ?? []);
	const duplicates = $derived(form?.duplicates ?? []);
</script>

<svelte:head>
	<title>{de.meals.new} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.meals.new} />

<form
	method="POST"
	class="flex flex-col gap-5"
	{@attach fromAction(enhance, () => ({ action }) => {
		submitting = true;
		const restoring = action.search.includes('/restore');
		return async ({ result, update }) => {
			if (result.type === 'redirect') {
				toast.success(restoring ? de.meals.restored : de.meals.created);
			}
			await update({ reset: false });
			submitting = false;
		};
	})}
>
	<!-- Rebuild the fields only for a new submit result, never on invalidation. -->
	{#key form}
		<MealFields
			{values}
			errors={form?.errors}
			pasteUrl
			prefill
			onsuggest={(tags: TagSuggestion[]) => (suggestions = tags)}
		/>
		<TagPicker
			selected={picked}
			tags={data.tags}
			categories={data.categories}
			suggested={suggestions}
		/>
	{/key}

	{#if form?.errors && Object.keys(form.errors).length > 0}
		<p role="alert" class="rounded-card-inner bg-destructive/10 px-4 py-3 text-sm text-destructive">
			{de.meals.errors.form}
		</p>
	{/if}

	{#if duplicates.length > 0}
		<div
			role="alert"
			class="flex flex-col gap-3 rounded-card border-2 border-accent bg-accent/30 p-4"
		>
			<p class="font-display text-lg font-semibold">{de.meals.duplicateTitle}</p>
			<p>{de.meals.duplicateText}</p>
			<ul class="flex flex-col gap-2">
				{#each duplicates as dup (dup.id)}
					<li class="flex flex-wrap items-center gap-2">
						<a
							href={resolve('/meals/[id]', { id: dup.id })}
							class="font-medium break-words text-primary underline underline-offset-4"
						>
							{dup.name}
						</a>
						{#if dup.archived}
							<span class="text-sm text-muted-foreground">{de.meals.duplicateArchived}</span>
							<Button
								type="submit"
								variant="secondary"
								formaction="{resolve('/meals/[id]', { id: dup.id })}?/restore"
								formnovalidate
								class="press h-11 rounded-full px-4 text-base"
							>
								<icons.restore data-icon="inline-start" aria-hidden="true" />
								{de.meals.duplicateRestore}
							</Button>
						{/if}
					</li>
				{/each}
			</ul>
			<Button
				type="submit"
				name="force"
				value="1"
				variant="outline"
				disabled={submitting}
				class="press h-12 self-start rounded-full px-5 text-base"
			>
				{de.meals.saveAnyway}
			</Button>
		</div>
	{/if}

	<Button type="submit" disabled={submitting} class="press h-12 rounded-full text-base">
		{de.common.save}
	</Button>
</form>
