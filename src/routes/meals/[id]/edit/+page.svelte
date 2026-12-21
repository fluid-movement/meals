<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import MealFields from '#lib/components/meals/meal-fields.svelte';
	import TagPicker from '#lib/components/meals/tag-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { de } from '#lib/i18n/de.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let submitting = $state(false);

	const values = $derived(form?.values ?? data.values);
	const picked = $derived(form?.picked ?? data.picked);
</script>

<svelte:head>
	<title>{de.meals.editTitle} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.meals.editTitle} subtitle={data.name} />

<form
	method="POST"
	class="flex flex-col gap-5"
	{@attach fromAction(enhance, () => () => {
		submitting = true;
		return async ({ result, update }) => {
			if (result.type === 'redirect') toast.success(de.meals.updated);
			await update({ reset: false });
			submitting = false;
		};
	})}
>
	<!-- Rebuild the fields only for a new submit result or another meal, never on invalidation. -->
	{#key data.id}
		{#key form}
			<MealFields {values} errors={form?.errors} detailsOpen />
			<TagPicker selected={picked} tags={data.tags} categories={data.categories} />
		{/key}
	{/key}

	{#if form?.errors && Object.keys(form.errors).length > 0}
		<p role="alert" class="rounded-card-inner bg-destructive/10 px-4 py-3 text-sm text-destructive">
			{de.meals.errors.form}
		</p>
	{/if}

	<div class="flex flex-col gap-2 sm:flex-row-reverse sm:justify-end">
		<Button type="submit" disabled={submitting} class="press h-12 rounded-full px-6 text-base">
			{de.common.save}
		</Button>
		<Button
			href={resolve('/meals/[id]', { id: data.id })}
			variant="ghost"
			class="press h-12 rounded-full px-6 text-base"
		>
			{de.common.cancel}
		</Button>
	</div>
</form>
