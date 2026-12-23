<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import { chip as choiceChip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { TAG_NAME_MAX } from '#lib/meal-schema.ts';
	import { normalizeName } from '#lib/normalize.ts';
	import { groupTags } from '#lib/tag-groups.ts';
	import { categoryIdOf, NO_CATEGORY } from '#lib/category-choice.ts';

	type Picked = { id: string | null; name: string; category_id: string | null };
	type Tag = { id: string; name: string; category_id: string | null };
	type Category = { id: string; name: string };

	let {
		selected,
		tags,
		categories,
		suggested = [],
		error
	}: {
		selected: Picked[];
		tags: Tag[];
		categories: Category[];
		/** Tags read from a recipe link: offered as chips, added only when tapped. */
		suggested?: Picked[];
		/** Why the server refused a new tag. */
		error?: string;
	} = $props();

	const p = de.tags.picker;

	// Local state: seeded from the props, then edited freely. Posted as one hidden `tag` field each.
	// svelte-ignore state_referenced_locally
	let picked = $state<Picked[]>([...selected]);
	let newName = $state('');
	let newCategory = $state(NO_CATEGORY);
	const categoryOptions = $derived([
		{ value: NO_CATEGORY, label: p.noCategory },
		...categories.map((c) => ({ value: c.id, label: c.name }))
	]);
	const newCategoryLabel = $derived(
		categoryOptions.find((o) => o.value === newCategory)?.label ?? p.noCategory
	);

	const isPicked = (tag: Tag) => picked.some((x) => x.id === tag.id);

	let suggestionsHidden = $state(false);
	$effect(() => {
		// A new set of suggestions (another link) shows the row again.
		void suggested;
		suggestionsHidden = false;
	});
	const isChosen = (s: Picked) =>
		picked.some((x) =>
			s.id ? x.id === s.id : !x.id && normalizeName(x.name) === normalizeName(s.name)
		);
	const openSuggestions = $derived(suggestionsHidden ? [] : suggested.filter((s) => !isChosen(s)));

	function accept(s: Picked) {
		if (isChosen(s)) return;
		// The server resolved names to existing tags; a match picked since then is reused too.
		const existing = s.id
			? undefined
			: tags.find((x) => normalizeName(x.name) === normalizeName(s.name));
		if (existing) {
			if (!isPicked(existing)) toggle(existing);
		} else {
			picked = [...picked, { id: s.id, name: s.name, category_id: s.category_id }];
		}
	}

	const groups = $derived(groupTags(tags, categories));

	function toggle(tag: Tag) {
		if (isPicked(tag)) picked = picked.filter((x) => x.id !== tag.id);
		else picked = [...picked, { id: tag.id, name: tag.name, category_id: tag.category_id }];
	}

	function addNew() {
		const name = newName.trim();
		if (!name) return;
		const normalized = normalizeName(name);
		const existing = tags.find((x) => normalizeName(x.name) === normalized);
		if (existing) {
			if (!isPicked(existing)) toggle(existing);
		} else if (!picked.some((x) => !x.id && normalizeName(x.name) === normalized)) {
			picked = [
				...picked,
				{
					id: null,
					name,
					// A category deleted meanwhile counts as none.
					category_id: categories.some((c) => c.id === newCategory)
						? categoryIdOf(newCategory)
						: null
				}
			];
		}
		newName = '';
	}

	/**
	 * Text still in "Neuer Tag" counts as added when the form is submitted. The hidden fields of the
	 * new state would render too late, so the picked tags go into the form data here.
	 */
	const addOnSubmit: Attachment<HTMLFieldSetElement> = (fieldset) => {
		const form = fieldset.form;
		if (!form) return;
		return on(form, 'formdata', ({ formData }) => {
			addNew();
			formData.delete('tag');
			for (const item of picked) formData.append('tag', JSON.stringify(item));
		});
	};

	const chip =
		'press inline-flex min-h-11 items-center gap-1 rounded-full border px-4 text-base transition-colors';
</script>

<fieldset class="flex min-w-0 flex-col gap-3 card-surface" {@attach addOnSubmit}>
	<legend class="inline-flex items-center gap-1.5 px-1 font-medium">
		<icons.tag aria-hidden="true" class="size-4 shrink-0" />{p.label}
	</legend>

	{#each picked as item (item.id ?? `new:${item.name}`)}
		<input type="hidden" name="tag" value={JSON.stringify(item)} />
	{/each}

	{#if picked.length === 0}
		<p class="text-sm text-muted-foreground">{p.empty}</p>
	{:else}
		<ul class="flex flex-wrap gap-2">
			{#each picked as item (item.id ?? `new:${item.name}`)}
				<li>
					<button
						type="button"
						class="{chip} border-primary bg-primary/15"
						aria-label={t('tags.picker.remove', { name: item.name })}
						onclick={() => (picked = picked.filter((x) => x !== item))}
					>
						{item.name}
						<icons.remove aria-hidden="true" class="size-4 shrink-0" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if openSuggestions.length > 0}
		<div class="flex flex-col gap-2 rounded-card-inner border-2 border-dashed border-accent p-3">
			<div class="flex items-start justify-between gap-2">
				<div>
					<p class="flex items-center gap-1.5 text-sm font-medium">
						<icons.suggestion aria-hidden="true" class="size-4 shrink-0" />{p.suggested}
					</p>
					<p class="text-xs text-muted-foreground">{p.suggestedHint}</p>
				</div>
				<Button
					type="button"
					variant="ghost"
					size="icon-touch"
					class="shrink-0"
					aria-label={p.dismiss}
					onclick={() => (suggestionsHidden = true)}
				>
					<icons.remove aria-hidden="true" class="size-5" />
				</Button>
			</div>
			<ul class="flex flex-wrap gap-2">
				{#each openSuggestions as s (s.id ?? `new:${s.name}`)}
					<li>
						<button
							type="button"
							class="{chip} border-dashed"
							aria-label={t('tags.picker.accept', { name: s.name })}
							onclick={() => accept(s)}
						>
							<icons.add aria-hidden="true" class="size-4 shrink-0" />
							{s.name}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if groups.length > 0}
		<!-- Closed until asked for: the chosen tags are listed above. -->
		<Collapsible.Root>
			<Collapsible.Trigger
				class="group flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full px-1 text-left text-sm font-medium text-muted-foreground outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			>
				<span>{p.available}</span>
				<icons.expand
					aria-hidden="true"
					class="size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180"
				/>
			</Collapsible.Trigger>
			<Collapsible.Content class="flex flex-col gap-2">
				{#each groups as group (group.key ?? 'none')}
					<div class="flex flex-col gap-1">
						<p class="text-xs text-muted-foreground">{group.label}</p>
						<ul class="flex flex-wrap gap-2">
							{#each group.tags as tag (tag.id)}
								<li>
									<Toggle
										pressed={isPicked(tag)}
										onPressedChange={() => toggle(tag)}
										class={choiceChip}
									>
										{tag.name}
									</Toggle>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</Collapsible.Content>
		</Collapsible.Root>
	{/if}

	<div class="flex flex-col gap-2 sm:flex-row sm:items-end">
		<div class="flex min-w-0 flex-1 flex-col gap-2">
			<Label for="new-tag-name">{p.newLabel}</Label>
			<Input
				id="new-tag-name"
				bind:value={newName}
				maxlength={TAG_NAME_MAX}
				aria-invalid={error ? true : undefined}
				aria-describedby={error ? 'new-tag-error' : undefined}
				placeholder={p.newPlaceholder}
				autocomplete="off"
				onkeydown={(e: KeyboardEvent) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						addNew();
					}
				}}
			/>
		</div>
		{#if categories.length > 0}
			<div class="flex flex-col gap-2 sm:w-52">
				<Label for="new-tag-category">{p.category}</Label>
				<Select.Root type="single" bind:value={newCategory}>
					<Select.Trigger id="new-tag-category" class="w-full">
						<span data-slot="select-value">{newCategoryLabel}</span>
					</Select.Trigger>
					<Select.Content>
						{#each categoryOptions as option (option.value)}
							<Select.Item value={option.value} label={option.label} />
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		{/if}
		<Button type="button" variant="outline" onclick={addNew}>
			<icons.add data-icon="inline-start" aria-hidden="true" />
			{p.add}
		</Button>
	</div>
	{#if error}<p id="new-tag-error" class="text-sm text-destructive">{error}</p>{/if}
</fieldset>
