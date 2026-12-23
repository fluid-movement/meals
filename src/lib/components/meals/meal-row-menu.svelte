<!-- Overflow menu of a meal row: request, plan or archive the meal. -->
<script lang="ts">
	import { icons } from '#lib/components/app/icons.ts';
	import RequestButton from '#lib/components/meals/request-button.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { de, t } from '#lib/i18n/de.ts';

	let {
		mealId,
		name,
		requestAction,
		onassign,
		onarchive
	}: {
		mealId: string;
		name: string;
		requestAction: string;
		onassign: () => void;
		onarchive: () => void;
	} = $props();

	let request: { submit: () => void } | undefined = $state();
	let trigger: HTMLElement | null = $state(null);

	// The chosen menu item disappears with the menu: hand the focus to the trigger first, so
	// closing the opened sheet or dialog brings it back there.
	function open(what: () => void) {
		trigger?.focus();
		what();
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				bind:ref={trigger}
				variant="ghost"
				size="icon"
				class="size-11 text-muted-foreground"
				aria-label={t('meals.rowActions', { name })}
			>
				<icons.rowMenu aria-hidden="true" class="size-6" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		<DropdownMenu.Item class="min-h-11 text-base" onSelect={() => request?.submit()}>
			<icons.wish aria-hidden="true" />
			{de.requests.request}
		</DropdownMenu.Item>
		<DropdownMenu.Item class="min-h-11 text-base" onSelect={() => open(onassign)}>
			<icons.schedule aria-hidden="true" />
			{de.search.assign}
		</DropdownMenu.Item>
		<DropdownMenu.Item class="min-h-11 text-base" onSelect={() => open(onarchive)}>
			<icons.archive aria-hidden="true" />
			{de.meals.archive}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<!-- Outside the menu: its content is unmounted as soon as an item is chosen. -->
<RequestButton bind:this={request} {mealId} action={requestAction} class="hidden" />
