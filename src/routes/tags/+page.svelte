<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { NO_CATEGORY } from '#lib/category-choice.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { TAG_NAME_MAX } from '#lib/meal-schema.ts';
	import { emptyFilters, serializeSearchFilters } from '#lib/search-filters.ts';
	import { submitForm, toastGone } from '#lib/submit-form.ts';
	import { isFocusLost } from '#lib/sw/client.svelte.ts';
	import { groupTags } from '#lib/tag-groups.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Tag = PageProps['data']['tags'][number];
	type Category = PageProps['data']['categories'][number];

	/**
	 * What an open dialog shows and holds: a snapshot of its entity, taken when it opens, and the
	 * input and error of its form. Refreshed data (focus refresh, the partner's rename or delete)
	 * changes neither.
	 */
	type Dialogs =
		| { kind: 'tag'; tag: Tag; name: string; categoryId: string; error: string }
		| { kind: 'merge'; source: Tag; target: Tag }
		| { kind: 'delete'; tag: Tag }
		| {
				kind: 'category';
				category: Category;
				name: string;
				targetId: string;
				mergeable: boolean;
				error: string;
		  }
		| { kind: 'deleteCategory'; category: Category };

	// `open` is separate from the dialog: its content stays until the close animation has finished.
	let open = $state(false);
	let dialog = $state<Dialogs | null>(null);
	let newCategory = $state('');
	// A refused name of the new category, shown inline.
	let newCategoryError = $state('');

	// A saved category change moves the tag's row, and the focus follows it once: when the dialog
	// has closed and the new row is there, in either order. Not state: nothing renders from it.
	let moved: { id: string; categoryId: string } | null = null;
	const editId = (id: string) => `edit-tag-${id}`;
	const isMovedRow = (tag: Tag | undefined) =>
		!!tag && tag.id === moved?.id && (tag.category_id ?? NO_CATEGORY) === moved.categoryId;

	/** Runs when a row's edit button mounts, and again with every new `tag` object. */
	const focusMoved = (tag: Tag) => (button: HTMLElement) => {
		if (isMovedRow(tag)) void takeFocus(button);
	};

	async function takeFocus(button: HTMLElement) {
		await tick();
		// While the dialog holds the focus, its closing does this.
		if (!moved || document.activeElement?.closest('[role="dialog"]')) return;
		moved = null;
		// The user may have gone elsewhere while the refresh was slow.
		if (isFocusLost()) button.focus();
	}

	function openDialog(next: Dialogs) {
		moved = null;
		dialog = next;
		open = true;
	}

	const openRename = (tag: Tag) =>
		openDialog({
			kind: 'tag',
			tag,
			name: tag.name,
			categoryId: tag.category_id ?? NO_CATEGORY,
			error: ''
		});

	function openCategory(category: Category) {
		const other = data.categories.find((c) => c.id !== category.id);
		openDialog({
			kind: 'category',
			category,
			name: category.name,
			targetId: other?.id ?? '',
			mergeable: other !== undefined,
			error: ''
		});
	}

	const s = de.tags;
	const tagById = $derived(new Map(data.tags.map((x) => [x.id, x])));
	const groups = $derived(groupTags(data.tags, data.categories));
	const count = (n: number) => (n === 1 ? s.mealCountOne : t('tags.mealCount', { n }));

	/** Active and archived meals apart, as the library shows only one of the two. */
	function counts(tag: Tag) {
		if (tag.archived_count === 0) return count(tag.meal_count);
		const archived = t('tags.archivedCount', { n: tag.archived_count });
		const active = tag.meal_count - tag.archived_count;
		return active === 0 ? archived : `${count(active)} · ${archived}`;
	}

	/** The query of the library filtered by the tag: the archive if it has no active meal. */
	const mealsQuery = (tag: Tag) =>
		serializeSearchFilters({
			...emptyFilters,
			inc: [tag.id],
			archived: tag.meal_count === tag.archived_count
		}).toString();

	/** The entity of the dialog is no longer in the data. */
	const gone = $derived.by(() => {
		if (!dialog) return false;
		if (dialog.kind === 'merge') {
			return !tagById.has(dialog.source.id) || !tagById.has(dialog.target.id);
		}
		if ('tag' in dialog) return !tagById.has(dialog.tag.id);
		const { id } = dialog.category;
		return !data.categories.some((c) => c.id === id);
	});
	// The partner deleted it: an own action closes the dialog before the data are refreshed.
	$effect(() => {
		if (!open || !gone) return;
		open = false;
		toastGone(s.errors.notFound);
	});

	const nameError = (data: Record<string, unknown> | null) =>
		(data?.errors as { name?: string } | undefined)?.name ?? '';

	/** For a form of the open dialog: a late answer never touches the next dialog. */
	const submit = (success: string) => {
		const own = dialog;
		return submitForm({
			success,
			onsuccess: () => {
				if (dialog !== own) return;
				if (own?.kind === 'tag') {
					const categoryId = offeredCategory(own.categoryId);
					if (categoryId !== (own.tag.category_id ?? NO_CATEGORY)) {
						moved = { id: own.tag.id, categoryId };
					}
				}
				open = false;
			},
			onfailure: (data) => {
				const text = nameError(data);
				if (open && dialog === own) {
					if (own && 'error' in own) own.error = text;
				}
				// A dialog closed meanwhile has no place for the message.
				else if (text) toast.error(text);
			}
		});
	};

	/** Ties a name field to its inline message while there is one. */
	const invalid = (error: string, id: string) =>
		error ? { 'aria-invalid': true, 'aria-describedby': id } : {};

	const categoryOptions = $derived([
		{ value: NO_CATEGORY, label: s.noCategory },
		...data.categories.map((c) => ({ value: c.id, label: c.name }))
	]);
	// A category deleted or merged meanwhile is not offered: the trigger then shows "no category".
	const offeredCategory = (id: string) =>
		categoryOptions.some((o) => o.value === id) ? id : NO_CATEGORY;
	const otherCategories = (id: string) =>
		data.categories.filter((c) => c.id !== id).map((c) => ({ value: c.id, label: c.name }));
	const labelOf = (options: { value: string; label: string }[], value: string) =>
		options.find((o) => o.value === value)?.label ?? '';
</script>

<svelte:head>
	<title>{s.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={s.title} subtitle={s.subtitle} />

{#if data.suggestions.length > 0}
	<section class="mb-6 flex flex-col gap-3 rounded-card border-2 border-accent bg-accent/30 p-4">
		<h2 class="flex items-center gap-2 font-display text-lg font-semibold">
			<icons.suggestion
				aria-hidden="true"
				class="size-5 shrink-0 text-primary"
			/>{s.suggestionsTitle}
		</h2>
		<p>{s.suggestionsText}</p>
		<ul class="flex flex-col gap-2">
			{#each data.suggestions as pair (pair.a + pair.b)}
				<li class="flex flex-wrap items-center gap-2">
					<span class="font-medium">{tagById.get(pair.a)?.name} · {tagById.get(pair.b)?.name}</span>
					<Button
						type="button"
						variant="secondary"
						onclick={() =>
							openDialog({
								kind: 'merge',
								source: tagById.get(pair.a)!,
								target: tagById.get(pair.b)!
							})}
					>
						<icons.merge data-icon="inline-start" aria-hidden="true" />
						{s.merge}
					</Button>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.tags.length === 0}
	<EmptyState icon={icons.tag} title={s.emptyTitle} text={s.emptyText} />
{:else}
	<div class="flex flex-col gap-6">
		{#each groups as group (group.key ?? 'none')}
			<section class="flex flex-col gap-2">
				<h2 class="font-display text-xl font-semibold wrap-anywhere">{group.label}</h2>
				<ul class="flex flex-col gap-2">
					{#each group.tags as tag (tag.id)}
						<li class="flex flex-col gap-2 card-surface">
							<div class="flex flex-nowrap items-center justify-between gap-2">
								<div class="min-w-0 flex-1 wrap-anywhere">
									{#if tag.meal_count > 0}
										<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved, plus a query -->
										<a
											href="{resolve('/meals')}?{mealsQuery(tag)}"
											class="press flex min-h-11 items-center gap-2 rounded-card-inner outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
										>
											<span class="min-w-0 flex-1">{@render label(tag)}</span>
											<icons.next
												aria-hidden="true"
												class="size-5 shrink-0 text-muted-foreground"
											/>
										</a>
										<!-- eslint-enable svelte/no-navigation-without-resolve -->
									{:else}
										{@render label(tag)}
									{/if}
									{#if tag.aliases.length > 0}
										<p class="text-sm text-muted-foreground">
											{t('tags.aliases', { names: tag.aliases.join(', ') })}
										</p>
									{/if}
								</div>
								<div class="flex shrink-0 gap-1">
									<Button
										id={editId(tag.id)}
										{@attach focusMoved(tag)}
										type="button"
										variant="ghost"
										size="icon-touch"
										aria-label={t('tags.renameLabel', { name: tag.name })}
										onclick={() => openRename(tag)}
									>
										<icons.edit aria-hidden="true" class="size-5" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon-touch"
										aria-label={t('tags.mergeLabel', { name: tag.name })}
										disabled={data.tags.length < 2}
										onclick={() =>
											openDialog({
												kind: 'merge',
												source: tag,
												target: data.tags.find((x) => x.id !== tag.id)!
											})}
									>
										<icons.merge aria-hidden="true" class="size-5" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon-touch"
										aria-label={t('tags.deleteLabel', { name: tag.name })}
										onclick={() => openDialog({ kind: 'delete', tag })}
									>
										<icons.delete aria-hidden="true" class="size-5" />
									</Button>
								</div>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}

<section class="mt-8 flex flex-col gap-3">
	<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
		<icons.category aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.categoriesTitle}
	</h2>
	<p class="text-muted-foreground">{s.categoriesText}</p>
	<ul class="flex flex-col gap-2">
		{#each data.categories as category (category.id)}
			<li class="flex items-center justify-between gap-2 card-surface">
				<span class="min-w-0 font-medium">{category.name}</span>
				<span class="flex shrink-0 gap-1">
					<Button
						type="button"
						variant="ghost"
						size="icon-touch"
						aria-label={t('tags.renameCategoryLabel', { name: category.name })}
						onclick={() => openCategory(category)}
					>
						<icons.edit aria-hidden="true" class="size-5" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-touch"
						aria-label={t('tags.deleteCategoryLabel', { name: category.name })}
						onclick={() => openDialog({ kind: 'deleteCategory', category })}
					>
						<icons.delete aria-hidden="true" class="size-5" />
					</Button>
				</span>
			</li>
		{/each}
	</ul>
	<form
		method="POST"
		action="?/createCategory"
		novalidate
		class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
		{@attach submitForm({
			success: s.saved,
			onsuccess: () => (newCategory = ''),
			onfailure: (data) => (newCategoryError = nameError(data))
		})}
	>
		<div class="flex flex-1 flex-col gap-2">
			<Label for="category-name">{s.newCategory}</Label>
			<Input
				id="category-name"
				name="name"
				bind:value={newCategory}
				maxlength={TAG_NAME_MAX}
				required
				autocomplete="off"
				placeholder={s.newCategoryPlaceholder}
				{...invalid(newCategoryError, 'category-name-error')}
			/>
		</div>
		<Button type="submit">
			<icons.add data-icon="inline-start" aria-hidden="true" />
			{s.createCategory}
		</Button>
		<div class="empty:hidden sm:w-full">
			{@render errorLine(newCategoryError, 'category-name-error')}
		</div>
	</form>
</section>

{#snippet label(tag: Tag)}
	<span class="block font-display text-lg font-semibold">{tag.name}</span>
	<span class="block text-sm text-muted-foreground">{counts(tag)}</span>
{/snippet}

{#snippet errorLine(error: string, id: string)}
	{#if error}
		<Alert.Root variant="destructive" {id}>
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{/if}
{/snippet}

<Dialog.Root
	bind:open
	onOpenChangeComplete={(value) => {
		if (!value) dialog = null;
	}}
>
	<Dialog.Content
		onCloseAutoFocus={(e) => {
			if (!moved) return;
			// Not back to the old row, which the refresh removes or has removed.
			e.preventDefault();
			document.getElementById(editId(moved.id))?.focus();
			if (isMovedRow(tagById.get(moved.id))) moved = null;
		}}
	>
		<!-- Every opening builds its own forms. -->
		{#key dialog}
			{#if dialog?.kind === 'tag'}
				{const own = $derived(dialog)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.rename}</Dialog.Title>
					<Dialog.Description>{s.renameHint}</Dialog.Description>
				</Dialog.Header>
				<form
					method="POST"
					action="?/renameTag"
					novalidate
					class="flex flex-col gap-3"
					{@attach submit(s.saved)}
				>
					<input type="hidden" name="id" value={own.tag.id} />
					<Label for="rename-name">{s.name}</Label>
					<Input
						id="rename-name"
						name="name"
						required
						bind:value={own.name}
						maxlength={TAG_NAME_MAX}
						autocomplete="off"
						{...invalid(own.error, 'tags-name-error')}
					/>
					{@render errorLine(own.error, 'tags-name-error')}
					<Label for="rename-category">{s.category}</Label>
					<Select.Root
						type="single"
						name="category_id"
						bind:value={() => offeredCategory(own.categoryId), (v) => (own.categoryId = v)}
					>
						<Select.Trigger id="rename-category" class="w-full">
							<span data-slot="select-value">
								{labelOf(categoryOptions, offeredCategory(own.categoryId))}
							</span>
						</Select.Trigger>
						<Select.Content>
							{#each categoryOptions as option (option.value)}
								<Select.Item value={option.value} label={option.label} />
							{/each}
						</Select.Content>
					</Select.Root>
					<Button type="submit">
						{de.common.save}
					</Button>
				</form>
			{:else if dialog?.kind === 'merge'}
				{const own = $derived(dialog)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.mergeTitle}</Dialog.Title>
					<Dialog.Description>
						{t('tags.mergeText', { source: own.source.name, target: own.target.name })}
					</Dialog.Description>
				</Dialog.Header>
				<form
					method="POST"
					action="?/mergeTags"
					class="flex flex-col gap-3"
					{@attach submit(s.merged)}
				>
					<input type="hidden" name="source_id" value={own.source.id} />
					<input type="hidden" name="target_id" value={own.target.id} />
					<Label for="merge-target">{s.mergeSurvivor}</Label>
					<div class="flex gap-2">
						<Select.Root
							type="single"
							bind:value={
								() => own.target.id,
								(id) => {
									const picked = tagById.get(id);
									if (picked) own.target = picked;
								}
							}
						>
							<Select.Trigger id="merge-target" class="min-w-0 flex-1">
								<span data-slot="select-value">{own.target.name}</span>
							</Select.Trigger>
							<Select.Content>
								{#each data.tags.filter((x) => x.id !== own.source.id) as tag (tag.id)}
									<Select.Item value={tag.id} label={tag.name} />
								{/each}
							</Select.Content>
						</Select.Root>
						<Button
							type="button"
							variant="outline"
							onclick={() => ([own.source, own.target] = [own.target, own.source])}
						>
							<icons.swap data-icon="inline-start" aria-hidden="true" />
							{s.mergeSwap}
						</Button>
					</div>
					<p class="rounded-card-inner bg-muted px-4 py-3 font-medium">
						{t('tags.mergeAffected', { n: own.source.meal_count })}
					</p>
					<Button type="submit">
						<icons.merge data-icon="inline-start" aria-hidden="true" />
						{s.merge}
					</Button>
				</form>
			{:else if dialog?.kind === 'delete'}
				{const tag = $derived(dialog.tag)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.deleteTitle}</Dialog.Title>
					<Dialog.Description>
						{t(tag.meal_count === 1 ? 'tags.deleteTextOne' : 'tags.deleteText', {
							name: tag.name,
							n: tag.meal_count
						})}
					</Dialog.Description>
				</Dialog.Header>
				<form
					method="POST"
					action="?/deleteTag"
					class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
					{@attach submit(s.deleted)}
				>
					<input type="hidden" name="id" value={tag.id} />
					<Button type="button" variant="ghost" onclick={() => (open = false)}>
						{de.common.cancel}
					</Button>
					<Button type="submit" variant="destructive">
						{de.common.delete}
					</Button>
				</form>
			{:else if dialog?.kind === 'category'}
				{const own = $derived(dialog)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.rename}</Dialog.Title>
				</Dialog.Header>
				<form
					method="POST"
					action="?/renameCategory"
					novalidate
					class="flex flex-col gap-3"
					{@attach submit(s.saved)}
				>
					<input type="hidden" name="id" value={own.category.id} />
					<Label for="category-rename">{s.name}</Label>
					<Input
						id="category-rename"
						name="name"
						required
						bind:value={own.name}
						maxlength={TAG_NAME_MAX}
						autocomplete="off"
						{...invalid(own.error, 'tags-name-error')}
					/>
					{@render errorLine(own.error, 'tags-name-error')}
					<Button type="submit">
						{de.common.save}
					</Button>
				</form>
				{#if own.mergeable}
					{const options = $derived(otherCategories(own.category.id))}
					<!-- A merged (deleted) target is never kept: the submit stays disabled until a valid pick. -->
					{const target = $derived(
						options.some((o) => o.value === own.targetId) ? own.targetId : ''
					)}
					<form
						method="POST"
						action="?/mergeCategories"
						class="flex flex-col gap-2"
						{@attach submit(s.merged)}
					>
						<input type="hidden" name="source_id" value={own.category.id} />
						<Label for="category-merge">{s.mergeCategoryInto}</Label>
						<div class="flex flex-col gap-2 sm:flex-row">
							<Select.Root
								type="single"
								name="target_id"
								bind:value={() => target, (v) => (own.targetId = v)}
							>
								<Select.Trigger id="category-merge" class="w-full min-w-0 sm:flex-1">
									<span data-slot="select-value">{labelOf(options, target)}</span>
								</Select.Trigger>
								<Select.Content>
									{#each options as option (option.value)}
										<Select.Item value={option.value} label={option.label} />
									{/each}
								</Select.Content>
							</Select.Root>
							<Button type="submit" variant="secondary" disabled={!target}>
								<icons.merge data-icon="inline-start" aria-hidden="true" />
								{s.merge}
							</Button>
						</div>
					</form>
				{/if}
			{:else if dialog?.kind === 'deleteCategory'}
				{const category = $derived(dialog.category)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.deleteCategoryTitle}</Dialog.Title>
					<Dialog.Description>{s.deleteCategoryText}</Dialog.Description>
				</Dialog.Header>
				<form
					method="POST"
					action="?/deleteCategory"
					class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
					{@attach submit(s.deleted)}
				>
					<input type="hidden" name="id" value={category.id} />
					<Button type="button" variant="ghost" onclick={() => (open = false)}>
						{de.common.cancel}
					</Button>
					<Button type="submit" variant="destructive">
						{de.common.delete}
					</Button>
				</form>
			{/if}
		{/key}
	</Dialog.Content>
</Dialog.Root>
