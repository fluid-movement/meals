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
	import { actionErrorMessage, isLoginRedirect } from '#lib/action-errors.ts';
	import { focusInvalid } from '#lib/focus-invalid.ts';
	import { de } from '#lib/i18n/de.ts';
	import { keepMealDraft, takeMealDraft, type MealDraft } from '#lib/meal-draft.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let submitting = $state(false);

	// Input kept from a submit with an expired session. Read after hydration, as the server does not
	// know it; once per address (path and query), as SvelteKit reuses the page for another one.
	let draft = $state.raw<MealDraft | null>(null);
	const address = $derived(page.url.pathname + page.url.search);
	$effect(() => {
		draft = takeMealDraft(address);
	});

	const values = $derived(form?.values ?? draft?.values ?? data.values);
	const picked = $derived(form?.picked ?? draft?.picked ?? data.picked);
</script>

<svelte:head>
	<title>{de.meals.editTitle} · {de.app.name}</title>
</svelte:head>

<PageHeader
	title={de.meals.editTitle}
	subtitle={data.name}
	backHref={resolve('/meals/[id]', { id: data.id })}
/>

<form
	method="POST"
	novalidate
	class="flex flex-col gap-5"
	{@attach fromAction(enhance, () => ({ action, formData, formElement }) => {
		submitting = true;
		return async ({ result, update }) => {
			if (isLoginRedirect(result)) keepMealDraft(action.pathname + action.search, formData);
			else if (result.type === 'redirect') toast.success(de.meals.updated);
			// update() on an error would swap the whole page for the error page, and on a refusal
			// without the form's values (the meal is gone) it would drop the typed ones.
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
	<!-- Rebuild the fields only for a new submit result, kept input or another meal, never on
	     invalidation. -->
	{#key data.id}
		{#key form ?? draft}
			<MealFields {values} books={data.books} errors={form?.errors} detailsOpen />
			<TagPicker
				selected={picked}
				tags={data.tags}
				categories={data.categories}
				error={form?.errors?.tags}
			/>
		{/key}
	{/key}

	{#if form?.errors && Object.keys(form.errors).length > 0}
		<Alert.Root variant="destructive">
			<Alert.Description>{de.meals.errors.form}</Alert.Description>
		</Alert.Root>
	{/if}

	<div class="flex flex-col gap-2 sm:flex-row-reverse sm:justify-end">
		<Button type="submit" disabled={submitting}>
			{de.common.save}
		</Button>
		<Button href={resolve('/meals/[id]', { id: data.id })} variant="ghost">
			{de.common.cancel}
		</Button>
	</div>
</form>
