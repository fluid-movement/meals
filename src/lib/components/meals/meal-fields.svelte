<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { resolve } from '$app/paths';
	import { onMount, tick, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { chip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import NotesField from '#lib/components/meals/notes-field.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { cn } from '#lib/utils.js';
	import type { MealFormErrors, MealFormValues } from '#lib/server/meal-form.ts';
	import type { TagSuggestion } from '#lib/server/metadata-tags.ts';

	let {
		values,
		books,
		errors = {},
		detailsOpen = false,
		prefill = false,
		onsuggest
	}: {
		values: MealFormValues;
		/** The household's cookbooks, to choose one. */
		books: { id: string; title: string }[];
		errors?: MealFormErrors;
		detailsOpen?: boolean;
		/** Fetches page metadata for a pasted or entered link and fills empty fields (new-meal form). */
		prefill?: boolean;
		/** Receives the tag suggestions of a prefilled link; they are only offered, never applied. */
		onsuggest?: (tags: TagSuggestion[]) => void;
	} = $props();

	const f = de.meals.fields;

	// The URL rows are local state: seeded from the values, then edited freely.
	// svelte-ignore state_referenced_locally
	let urls = $state(values.urls.length > 0 ? [...values.urls] : ['']);

	// A link prefill may fill the name: local state too, seeded from the values.
	// svelte-ignore state_referenced_locally
	let name = $state(values.name);
	// svelte-ignore state_referenced_locally
	let effort = $state(values.effort);
	// svelte-ignore state_referenced_locally
	let bookId = $state(values.book_id);

	// A Select item cannot have an empty value; the hidden field posts "" for it.
	const NO_BOOK = 'none';
	const bookOptions = $derived([
		{ value: NO_BOOK, label: f.bookNone },
		// After a refused save the page still lists the deleted book.
		...books
			.filter(({ id }) => !(errors.book_id && id === values.book_id))
			.map(({ id, title }) => ({ value: id, label: title }))
	]);
	// A book deleted meanwhile is not offered: the trigger then shows "no cookbook".
	const chosenBook = $derived(bookOptions.find((o) => o.value === bookId) ?? bookOptions[0]);

	// svelte-ignore state_referenced_locally
	let open = $state(
		detailsOpen ||
			Object.keys(errors).some((key) => key !== 'name' && key !== 'tags') ||
			Object.entries(values).some(([key, value]) =>
				key === 'name' ? false : Array.isArray(value) ? value.some(Boolean) : value !== ''
			)
	);

	type Metadata = {
		name?: string;
		suggestions: TagSuggestion[];
	};

	let prefilledUrl = '';
	let prefilling = $state(false);

	/**
	 * Asks the server for the link's name and tags and fills the name only if it is still empty.
	 * On any failure the link simply stays as it is and the meal can be saved anyway.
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

	/** What `field` gives its control. */
	type Control = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string };
</script>

{#snippet fieldError(message: string | undefined, id: string)}
	{#if message}<p {id} class="text-sm text-destructive">{message}</p>{/if}
{/snippet}

<!-- Label, control, hint and error of one field; the control spreads what ties it to them. -->
{#snippet field(
	id: string,
	label: string,
	error: string | undefined,
	control: Snippet<[Control]>,
	hint?: string,
	labelClass?: string
)}
	{const described = $derived(
		[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
	)}
	<div class="flex min-w-0 flex-col gap-2">
		<!-- The click also reaches the notes editor, which `for` does not. -->
		<Label
			id="{id}-label"
			for={id}
			class={labelClass}
			onclick={() => document.getElementById(id)?.focus()}
		>
			{label}
		</Label>
		{@render control({
			id,
			'aria-invalid': error ? true : undefined,
			'aria-describedby': described || undefined
		})}
		{#if hint}<p id="{id}-hint" class="text-sm text-muted-foreground">{hint}</p>{/if}
		{@render fieldError(error, `${id}-error`)}
	</div>
{/snippet}

{#snippet nameControl(control: Control)}
	<Input
		{...control}
		name="name"
		required
		bind:value={name}
		maxlength={MEAL_LIMITS.name}
		placeholder={f.namePlaceholder}
		autocomplete="off"
	/>
{/snippet}

{#snippet bookControl(control: Control)}
	<input
		type="hidden"
		name="book_id"
		value={chosenBook.value === NO_BOOK ? '' : chosenBook.value}
	/>
	<Select.Root type="single" bind:value={() => chosenBook.value, (v) => (bookId = v)}>
		<Select.Trigger {...control} class="w-full min-w-0">
			<span data-slot="select-value" class="min-w-0 truncate">{chosenBook.label}</span>
		</Select.Trigger>
		<Select.Content>
			{#each bookOptions as option (option.value)}
				<Select.Item value={option.value} label={option.label} />
			{/each}
		</Select.Content>
	</Select.Root>
{/snippet}

{#snippet bookPageControl(control: Control)}
	<Input
		{...control}
		name="book_page"
		value={values.book_page}
		maxlength={MEAL_LIMITS.bookPage}
		inputmode="numeric"
	/>
{/snippet}

{#snippet notesControl(control: Control)}
	<NotesField {...control} labelledby="{control.id}-label" value={values.notes} />
{/snippet}

{@render field('meal-name', f.name, errors.name, nameControl, undefined, 'text-base')}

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

		<div class="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
			{#if books.length > 0}
				{@render field('meal-book', f.book, errors.book_id, bookControl)}
			{:else}
				<div class="flex min-w-0 flex-col gap-2">
					<p class="text-sm leading-none font-medium">{f.book}</p>
					<p class="text-sm text-muted-foreground">
						{f.booksEmpty}
						<a
							href={resolve('/sources')}
							class="flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
						>
							{f.booksAdd}
						</a>
					</p>
				</div>
			{/if}
			{@render field('meal-book-page', f.bookPage, errors.book_page, bookPageControl)}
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

		{@render field('meal-notes', f.notes, errors.notes, notesControl)}
	</Collapsible.Content>
</Collapsible.Root>
