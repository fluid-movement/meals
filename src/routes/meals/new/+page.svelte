<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import MealFields from '#lib/components/meals/meal-fields.svelte';
	import TagPicker from '#lib/components/meals/tag-picker.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { actionErrorMessage, isLoginRedirect } from '#lib/action-errors.ts';
	import { focusInvalid } from '#lib/focus-invalid.ts';
	import { de } from '#lib/i18n/de.ts';
	import { keepMealDraft, takeMealDraft, type MealDraft } from '#lib/meal-draft.ts';
	import type { TagSuggestion } from '#lib/server/metadata-tags.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let submitting = $state(false);
	let suggestions = $state<TagSuggestion[]>([]);

	// Input kept from a submit with an expired session. Read after hydration, as the server does not
	// know it; once per address (path and query), as SvelteKit reuses the page for another one.
	let draft = $state.raw<MealDraft | null>(null);
	const address = $derived(page.url.pathname + page.url.search);
	$effect(() => {
		draft = takeMealDraft(address);
	});

	const values = $derived(form?.values ?? draft?.values ?? data.values);
	const picked = $derived(form?.picked ?? draft?.picked ?? []);
	const duplicates = $derived(form?.duplicates ?? []);
</script>

<svelte:head>
	<title>{de.meals.new} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.meals.new} backHref={resolve('/meals')} />

<form
	method="POST"
	novalidate
	class="flex flex-col gap-5"
	{@attach fromAction(enhance, () => ({ action, formData, formElement }) => {
		submitting = true;
		const restoring = action.search.startsWith('?/restore');
		return async ({ result, update }) => {
			if (isLoginRedirect(result)) {
				// "restore" gives up this form for the other meal, and the login leads there.
				if (!restoring) keepMealDraft(action.pathname + action.search, formData);
			} else if (result.type === 'redirect' || result.type === 'success') {
				// "restore" answers with success, and update() then leads to that meal.
				toast.success(restoring ? de.meals.restored : de.meals.created);
			}
			// update() on an error would swap the whole page for the error page, and on a refused
			// "restore" (the other meal is gone) it would leave this form.
			if (result.type === 'error') toast.error(actionErrorMessage(result));
			else if (result.type === 'failure' && typeof result.data?.error === 'string') {
				toast.error(result.data.error);
			} else {
				await update({ reset: false });
				if (result.type === 'failure') await focusInvalid(formElement);
			}
			submitting = false;
		};
	})}
>
	<!-- Rebuild the fields only for a new submit result or kept input, never on invalidation. -->
	{#key form ?? draft}
		<MealFields
			{values}
			books={data.books}
			errors={form?.errors}
			prefill
			onsuggest={(tags: TagSuggestion[]) => (suggestions = tags)}
		/>
		<TagPicker
			selected={picked}
			tags={data.tags}
			categories={data.categories}
			suggested={suggestions}
			error={form?.errors?.tags}
		/>
	{/key}

	{#if form?.errors && Object.keys(form.errors).length > 0}
		<Alert.Root variant="destructive">
			<Alert.Description>{de.meals.errors.form}</Alert.Description>
		</Alert.Root>
	{/if}

	{#if duplicates.length > 0}
		<Alert.Root variant="warning" class="gap-3">
			<Alert.Title class="font-display text-lg font-semibold">
				{de.meals.duplicateTitle}
			</Alert.Title>
			<Alert.Description>{de.meals.duplicateText}</Alert.Description>
			<ul class="flex flex-col gap-2">
				{#each duplicates as dup (dup.id)}
					<li class="flex flex-wrap items-center gap-2">
						<a
							href={resolve('/meals/[id]', { id: dup.id })}
							class="flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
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
				class="justify-self-start"
			>
				{de.meals.saveAnyway}
			</Button>
		</Alert.Root>
	{/if}

	<div class="flex flex-col gap-2 sm:flex-row-reverse sm:justify-end">
		<Button type="submit" disabled={submitting}>
			{de.common.save}
		</Button>
		<Button href={resolve('/meals')} variant="ghost">
			{de.common.cancel}
		</Button>
	</div>
</form>
