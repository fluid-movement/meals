<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { toast } from 'svelte-sonner';
	import { de, t } from '#lib/i18n/de.ts';
	import { firstHttpUrl } from '#lib/share.ts';
	import type { MealFormErrors, MealFormValues } from '#lib/server/meal-form.ts';

	let {
		values,
		errors = {},
		detailsOpen = false,
		pasteUrl = false
	}: {
		values: MealFormValues;
		errors?: MealFormErrors;
		detailsOpen?: boolean;
		/** Shows a button that adds the first link from the clipboard (new-meal form). */
		pasteUrl?: boolean;
	} = $props();

	const f = de.meals.fields;

	// The URL rows are local state: seeded from the values, then edited freely.
	// svelte-ignore state_referenced_locally
	let urls = $state(values.urls.length > 0 ? [...values.urls] : ['']);

	// svelte-ignore state_referenced_locally
	let open = $state(
		detailsOpen ||
			Object.keys(errors).some((key) => key !== 'name') ||
			Object.entries(values).some(([key, value]) =>
				key === 'name' ? false : Array.isArray(value) ? value.some(Boolean) : value !== ''
			)
	);

	// Links from browsers without the Android share sheet: read the first URL from the clipboard.
	async function pasteFromClipboard() {
		let text: string;
		try {
			text = await navigator.clipboard.readText();
		} catch {
			toast.error(f.pasteUrlDenied);
			return;
		}
		const url = firstHttpUrl(text);
		if (!url) {
			toast.info(f.pasteUrlEmpty);
			return;
		}
		const empty = urls.findIndex((u) => u.trim() === '');
		if (empty >= 0) urls[empty] = url;
		else urls.push(url);
		open = true;
	}

	const efforts = [
		{ value: '', label: f.effortNone, emoji: '🤷' },
		{ value: '1', label: de.meals.effort[1], emoji: '🔥' },
		{ value: '2', label: de.meals.effort[2], emoji: '🔥🔥' },
		{ value: '3', label: de.meals.effort[3], emoji: '🔥🔥🔥' }
	];

	const inputClass = 'h-12 text-base';
</script>

{#snippet fieldError(message: string | undefined, id: string)}
	{#if message}<p {id} class="text-sm text-destructive">{message}</p>{/if}
{/snippet}

<div class="flex flex-col gap-2">
	<Label for="meal-name" class="text-base">{f.name}</Label>
	<Input
		id="meal-name"
		name="name"
		required
		value={values.name}
		placeholder={f.namePlaceholder}
		autocomplete="off"
		aria-invalid={errors.name ? true : undefined}
		aria-describedby={errors.name ? 'meal-name-error' : undefined}
		class={inputClass}
	/>
	{@render fieldError(errors.name, 'meal-name-error')}
</div>

{#if pasteUrl}
	<Button
		type="button"
		variant="outline"
		class="press h-11 self-start rounded-full px-4 text-base"
		onclick={pasteFromClipboard}
	>
		📋 {f.pasteUrl}
	</Button>
{/if}

<details bind:open class="group rounded-3xl border bg-card">
	<summary
		class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-3xl px-4 py-3 font-medium select-none"
	>
		<span>✨ {f.moreDetails}</span>
		<span aria-hidden="true" class="transition-transform group-open:rotate-180">▾</span>
	</summary>

	<div class="flex flex-col gap-5 px-4 pt-1 pb-4">
		<fieldset class="flex min-w-0 flex-col gap-2">
			<legend class="mb-2 text-sm font-medium">{f.urls}</legend>
			{#each urls, i}
				<div class="flex gap-2">
					<label for="meal-url-{i}" class="sr-only">{t('meals.fields.url', { n: i + 1 })}</label>
					<Input
						id="meal-url-{i}"
						name="url"
						type="url"
						inputmode="url"
						bind:value={urls[i]}
						placeholder={f.urlPlaceholder}
						autocomplete="off"
						aria-invalid={errors.urls ? true : undefined}
						class="{inputClass} min-w-0 flex-1"
					/>
					{#if urls.length > 1 || urls[i] !== ''}
						<Button
							type="button"
							variant="ghost"
							class="press size-12 shrink-0 rounded-full text-lg"
							aria-label={f.removeUrl}
							onclick={() => {
								urls.splice(i, 1);
								if (urls.length === 0) urls.push('');
							}}
						>
							✕
						</Button>
					{/if}
				</div>
			{/each}
			{@render fieldError(errors.urls, 'meal-urls-error')}
			<Button
				type="button"
				variant="outline"
				class="press h-11 self-start rounded-full px-4 text-base"
				onclick={() => urls.push('')}
			>
				＋ {f.addUrl}
			</Button>
		</fieldset>

		<div class="grid grid-cols-[1fr_6rem] gap-3">
			<div class="flex min-w-0 flex-col gap-2">
				<Label for="meal-book-title">{f.bookTitle}</Label>
				<Input
					id="meal-book-title"
					name="book_title"
					value={values.book_title}
					placeholder={f.bookTitlePlaceholder}
					class={inputClass}
				/>
			</div>
			<div class="flex min-w-0 flex-col gap-2">
				<Label for="meal-book-page">{f.bookPage}</Label>
				<Input
					id="meal-book-page"
					name="book_page"
					value={values.book_page}
					inputmode="numeric"
					class={inputClass}
				/>
			</div>
		</div>

		<fieldset class="flex min-w-0 flex-col gap-2">
			<legend class="mb-2 text-sm font-medium">{f.effort}</legend>
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each efforts as option (option.value)}
					<label
						class="press flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-2xl border px-2 text-center text-sm has-checked:border-primary has-checked:bg-primary/15 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
					>
						<input
							type="radio"
							name="effort"
							value={option.value}
							checked={values.effort === option.value}
							class="sr-only"
						/>
						<span aria-hidden="true" class="whitespace-nowrap">{option.emoji}</span>
						<span>{option.label}</span>
					</label>
				{/each}
			</div>
			{@render fieldError(errors.effort, 'meal-effort-error')}
		</fieldset>

		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
			{#each [{ key: 'prep_minutes', label: f.prepMinutes }, { key: 'cook_minutes', label: f.cookMinutes }, { key: 'servings', label: f.servings }] as const as field (field.key)}
				<div class="flex min-w-0 flex-col gap-2">
					<Label for="meal-{field.key}">{field.label}</Label>
					<Input
						id="meal-{field.key}"
						name={field.key}
						type="number"
						inputmode="numeric"
						min="0"
						step="1"
						value={values[field.key]}
						aria-invalid={errors[field.key] ? true : undefined}
						class={inputClass}
					/>
					{@render fieldError(errors[field.key], `meal-${field.key}-error`)}
				</div>
			{/each}
		</div>

		<div class="flex flex-col gap-2">
			<Label for="meal-image">{f.image}</Label>
			<Input
				id="meal-image"
				name="image"
				type="url"
				inputmode="url"
				value={values.image}
				placeholder={f.urlPlaceholder}
				autocomplete="off"
				aria-invalid={errors.image ? true : undefined}
				aria-describedby="meal-image-hint"
				class={inputClass}
			/>
			<p id="meal-image-hint" class="text-sm text-muted-foreground">{f.imageHint}</p>
			{@render fieldError(errors.image, 'meal-image-error')}
		</div>

		<div class="flex flex-col gap-2">
			<Label for="meal-notes">{f.notes}</Label>
			<Textarea
				id="meal-notes"
				name="notes"
				value={values.notes}
				placeholder={f.notesPlaceholder}
				rows={4}
				class="text-base"
			/>
		</div>
	</div>
</details>
