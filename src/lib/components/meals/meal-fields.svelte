<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { chip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { cn } from '#lib/utils.js';
	import { firstHttpUrl } from '#lib/share.ts';
	import type { MealFormErrors, MealFormValues } from '#lib/server/meal-form.ts';
	import type { TagSuggestion } from '#lib/server/metadata-tags.ts';

	let {
		values,
		errors = {},
		detailsOpen = false,
		pasteUrl = false,
		prefill = false,
		onsuggest
	}: {
		values: MealFormValues;
		errors?: MealFormErrors;
		detailsOpen?: boolean;
		/** Shows a button that adds the first link from the clipboard (new-meal form). */
		pasteUrl?: boolean;
		/** Fetches page metadata for a pasted or entered link and fills empty fields (new-meal form). */
		prefill?: boolean;
		/** Receives the tag suggestions of a prefilled link; they are only offered, never applied. */
		onsuggest?: (tags: TagSuggestion[]) => void;
	} = $props();

	const f = de.meals.fields;

	// The URL rows are local state: seeded from the values, then edited freely.
	// svelte-ignore state_referenced_locally
	let urls = $state(values.urls.length > 0 ? [...values.urls] : ['']);

	// Fields a link prefill may fill: local state too, seeded from the values.
	// svelte-ignore state_referenced_locally
	let name = $state(values.name);
	// svelte-ignore state_referenced_locally
	let image = $state(values.image);
	// Number inputs bind numbers; null is an empty field.
	const toCount = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
	// svelte-ignore state_referenced_locally
	let counts = $state<Record<'prep_minutes' | 'cook_minutes' | 'servings', number | null>>({
		prep_minutes: toCount(values.prep_minutes),
		cook_minutes: toCount(values.cook_minutes),
		servings: toCount(values.servings)
	});

	// svelte-ignore state_referenced_locally
	let effort = $state(values.effort);

	// svelte-ignore state_referenced_locally
	let open = $state(
		detailsOpen ||
			Object.keys(errors).some((key) => key !== 'name' && key !== 'tags') ||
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
		void prefillFrom(url);
	}

	type Metadata = {
		name?: string;
		image?: string;
		prepMinutes?: number;
		cookMinutes?: number;
		totalMinutes?: number;
		suggestions: TagSuggestion[];
	};

	let prefilledUrl = '';
	let prefilling = $state(false);

	/**
	 * Asks the server for the link's name, image and times and fills only fields that are still
	 * empty. On any failure the link simply stays as it is and the meal can be saved anyway.
	 */
	async function prefillFrom(raw: string) {
		const url = raw.trim();
		if (!prefill || prefilling || url === prefilledUrl || !/^https?:\/\//i.test(url)) return;
		prefilledUrl = url;
		prefilling = true;
		const loading = toast.loading(f.prefillLoading);
		try {
			const res = await fetch(resolve('/api/metadata'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ url })
			});
			const data = (await res.json()) as { ok: boolean; metadata?: Metadata };
			if (!res.ok || !data.ok || !data.metadata) throw new Error('no metadata');
			apply(data.metadata);
			toast.success(f.prefillDone, { id: loading });
		} catch {
			toast.info(f.prefillFailed, { id: loading });
		} finally {
			prefilling = false;
		}
	}

	function apply(meta: Metadata) {
		if (!name.trim() && meta.name) name = meta.name;
		if (!image.trim() && meta.image) image = meta.image;
		// Only a total time: it goes into the cook time, minus a known prep time.
		const cook =
			meta.cookMinutes ??
			(meta.totalMinutes !== undefined
				? meta.totalMinutes - (meta.prepMinutes ?? 0) || undefined
				: undefined);
		if (counts.prep_minutes == null && meta.prepMinutes) counts.prep_minutes = meta.prepMinutes;
		if (counts.cook_minutes == null && cook && cook > 0) counts.cook_minutes = cook;
		if (meta.image || meta.prepMinutes || cook) open = true;
		onsuggest?.(meta.suggestions);
	}

	// Shared links (/share -> /meals/new?url=) arrive with the link already filled in.
	onMount(() => {
		let mounted = true;
		// After a tick: the page may replace these fields right away with input kept from before a login.
		void tick().then(() => {
			if (mounted && prefill && !name.trim() && urls[0]) void prefillFrom(urls[0]);
		});
		return () => {
			mounted = false;
		};
	});

	const efforts = [
		{ value: '', label: f.effortNone, level: 0 },
		{ value: '1', label: de.meals.effort[1], level: 1 },
		{ value: '2', label: de.meals.effort[2], level: 2 },
		{ value: '3', label: de.meals.effort[3], level: 3 }
	];

	const uid = $props.id();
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
		bind:value={name}
		maxlength={MEAL_LIMITS.name}
		placeholder={f.namePlaceholder}
		autocomplete="off"
		aria-invalid={errors.name ? true : undefined}
		aria-describedby={errors.name ? 'meal-name-error' : undefined}
	/>
	{@render fieldError(errors.name, 'meal-name-error')}
</div>

{#if pasteUrl}
	<Button type="button" variant="outline" class="self-start" onclick={pasteFromClipboard}>
		<icons.paste data-icon="inline-start" aria-hidden="true" />
		{f.pasteUrl}
	</Button>
{/if}

<Collapsible.Root bind:open class="rounded-card border bg-card">
	<Collapsible.Trigger
		class="group flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-card px-4 py-3 text-left font-medium outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
	>
		<span>{f.moreDetails}</span>
		<icons.expand
			aria-hidden="true"
			class="size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180"
		/>
	</Collapsible.Trigger>

	<!-- No {#if}: collapsed fields stay in the DOM (hidden) and still post, so saving keeps them. -->
	<Collapsible.Content class="flex flex-col gap-5 px-4 pt-1 pb-4">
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
						maxlength={MEAL_LIMITS.url}
						onchange={() => prefillFrom(urls[i])}
						onpaste={() => setTimeout(() => void prefillFrom(urls[i]))}
						placeholder={f.urlPlaceholder}
						autocomplete="off"
						aria-invalid={errors.urls ? true : undefined}
						aria-describedby={errors.urls ? 'meal-urls-error' : undefined}
						class="min-w-0 flex-1"
					/>
					{#if urls.length > 1 || urls[i] !== ''}
						<Button
							type="button"
							variant="ghost"
							size="icon-touch"
							class="shrink-0"
							aria-label={f.removeUrl}
							onclick={() => {
								urls.splice(i, 1);
								if (urls.length === 0) urls.push('');
							}}
						>
							<icons.remove aria-hidden="true" class="size-5" />
						</Button>
					{/if}
				</div>
			{/each}
			{@render fieldError(errors.urls, 'meal-urls-error')}
			<Button type="button" variant="outline" class="self-start" onclick={() => urls.push('')}>
				<icons.add data-icon="inline-start" aria-hidden="true" />
				{f.addUrl}
			</Button>
		</fieldset>

		<div class="grid grid-cols-[1fr_6rem] gap-3">
			<div class="flex min-w-0 flex-col gap-2">
				<Label for="meal-book-title">{f.bookTitle}</Label>
				<Input
					id="meal-book-title"
					name="book_title"
					value={values.book_title}
					maxlength={MEAL_LIMITS.bookTitle}
					placeholder={f.bookTitlePlaceholder}
					aria-invalid={errors.book_title ? true : undefined}
					aria-describedby={errors.book_title ? 'meal-book-title-error' : undefined}
				/>
				{@render fieldError(errors.book_title, 'meal-book-title-error')}
			</div>
			<div class="flex min-w-0 flex-col gap-2">
				<Label for="meal-book-page">{f.bookPage}</Label>
				<Input
					id="meal-book-page"
					name="book_page"
					value={values.book_page}
					maxlength={MEAL_LIMITS.bookPage}
					inputmode="numeric"
					aria-invalid={errors.book_page ? true : undefined}
					aria-describedby={errors.book_page ? 'meal-book-page-error' : undefined}
				/>
				{@render fieldError(errors.book_page, 'meal-book-page-error')}
			</div>
		</div>

		<fieldset class="flex min-w-0 flex-col gap-2">
			<legend id="{uid}-effort" class="mb-2 text-sm font-medium">{f.effort}</legend>
			<RadioGroup.Root
				bind:value={effort}
				name="effort"
				orientation="horizontal"
				aria-labelledby="{uid}-effort"
				aria-invalid={errors.effort ? true : undefined}
				aria-describedby={errors.effort ? 'meal-effort-error' : undefined}
				class="grid grid-cols-2 gap-2 sm:grid-cols-4"
			>
				<!-- flex-wrap: on narrow phones the flames go above the label instead of splitting it. -->
				{#each efforts as option (option.value)}
					<RadioGroup.Item
						value={option.value}
						class={cn(
							chip,
							'min-h-12 flex-wrap content-center gap-y-0 rounded-card-inner px-2 py-1 text-center text-sm'
						)}
					>
						{#if option.level > 0}<EffortIndicator level={option.level} decorative />{/if}
						<span>{option.label}</span>
					</RadioGroup.Item>
				{/each}
			</RadioGroup.Root>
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
						bind:value={counts[field.key]}
						enterkeyhint="done"
						aria-invalid={errors[field.key] ? true : undefined}
						aria-describedby={errors[field.key] ? `meal-${field.key}-error` : undefined}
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
				bind:value={image}
				maxlength={MEAL_LIMITS.url}
				placeholder={f.urlPlaceholder}
				autocomplete="off"
				aria-invalid={errors.image ? true : undefined}
				aria-describedby={errors.image ? 'meal-image-hint meal-image-error' : 'meal-image-hint'}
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
				maxlength={MEAL_LIMITS.notes}
				placeholder={f.notesPlaceholder}
				rows={4}
				class="text-base"
				aria-invalid={errors.notes ? true : undefined}
				aria-describedby={errors.notes ? 'meal-notes-error' : undefined}
			/>
			{@render fieldError(errors.notes, 'meal-notes-error')}
		</div>
	</Collapsible.Content>
</Collapsible.Root>
