<!--
	Searchable single choice for long lists (shadcn-svelte Combobox recipe: Popover + Command). The
	trigger looks like the Select trigger (field token). The value is client state; pass `name` only
	when a form should post it (an explicit hidden input then carries the value).
-->
<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { tick } from 'svelte';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { normalizeName } from '#lib/normalize.ts';
	import { cn } from '#lib/utils.js';

	type Option = { value: string; label: string };

	let {
		options,
		value = $bindable(''),
		id,
		name,
		placeholder = de.combobox.placeholder,
		searchPlaceholder = de.combobox.search,
		emptyText = de.combobox.empty,
		class: className,
		onValueChange
	}: {
		options: Option[];
		value?: string;
		/** Id of the trigger, for a `<Label for>`. */
		id?: string;
		name?: string;
		placeholder?: string;
		searchPlaceholder?: string;
		emptyText?: string;
		class?: string;
		onValueChange?: (value: string) => void;
	} = $props();

	let open = $state(false);
	let trigger = $state<HTMLButtonElement | null>(null);

	const selected = $derived(options.find((o) => o.value === value));

	// Items are keyed by value (ids); the search matches the label only, folded like every
	// other search in the app ("spaetzle" finds "Spätzle").
	function filter(_value: string, search: string, keywords?: string[]) {
		const needle = normalizeName(search);
		if (!needle) return 1;
		return keywords?.some((k) => normalizeName(k).includes(needle)) ? 1 : 0;
	}

	async function pick(next: string) {
		value = next;
		onValueChange?.(next);
		open = false;
		await tick();
		trigger?.focus();
	}
</script>

{#if name}<input type="hidden" {name} {value} />{/if}

<Popover.Root bind:open>
	<Popover.Trigger bind:ref={trigger} {id}>
		{#snippet child({ props })}
			<button
				{...props}
				type="button"
				role="combobox"
				aria-expanded={open}
				data-slot="combobox-trigger"
				class={cn(
					'flex h-(--field-height) w-full min-w-0 items-center justify-between gap-1.5 rounded-(--radius-field) border border-input bg-transparent px-3 text-left text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50',
					className
				)}
			>
				<span class={cn('truncate', !selected && 'text-muted-foreground')}>
					{selected?.label ?? placeholder}
				</span>
				<ChevronDownIcon aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" />
			</button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		class="flex max-h-[min(24rem,var(--bits-popover-content-available-height))] w-(--bits-popover-anchor-width) min-w-64 flex-col gap-0 p-0"
	>
		<!-- `label` names the search field: bits-ui points it at this hidden label. -->
		<Command.Root {filter} label={searchPlaceholder} class="min-h-0 flex-1">
			<Command.Input placeholder={searchPlaceholder} />
			<Command.List class="max-h-none min-h-0 flex-1 overscroll-contain p-1">
				<Command.Empty>{emptyText}</Command.Empty>
				{#each options as option (option.value)}
					<Command.Item
						value={option.value}
						keywords={[option.label]}
						data-checked={option.value === value}
						class="min-h-11 text-base"
						onSelect={() => pick(option.value)}
					>
						{option.label}
					</Command.Item>
				{/each}
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
