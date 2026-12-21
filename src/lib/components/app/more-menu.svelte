<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- static app routes, no base path; some routes land in later issues */
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { CLEAR_DATA_CACHES, type AppMessage } from '#lib/sw/messages.ts';
	import { cn } from '#lib/utils.js';
	import { moreIcon, moreNav, logoutIcon } from './nav-items.ts';

	let { class: className, side = 'top' }: { class?: string; side?: 'top' | 'right' } = $props();

	let logoutForm: HTMLFormElement | undefined = $state();

	// The logout response also sends Clear-Site-Data; this covers browsers that ignore it.
	function logout() {
		const message: AppMessage = { type: CLEAR_DATA_CACHES };
		navigator.serviceWorker?.controller?.postMessage(message);
		logoutForm?.requestSubmit();
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger class={className} aria-label={de.nav.moreMenu}>
		<HugeiconsIcon icon={moreIcon} strokeWidth={2} class="size-6" />
		<span>{de.nav.more}</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content {side} align="end" class={cn('min-w-48')}>
		{#each moreNav as item (item.href)}
			<DropdownMenu.Item class="min-h-11 text-base">
				{#snippet child({ props })}
					<a href={item.href} {...props}>
						<HugeiconsIcon icon={item.icon} strokeWidth={2} />
						{item.label}
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/each}
		<DropdownMenu.Separator />
		<DropdownMenu.Item variant="destructive" class="min-h-11 text-base" onSelect={logout}>
			<HugeiconsIcon icon={logoutIcon} strokeWidth={2} />
			{de.nav.logout}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<form bind:this={logoutForm} method="POST" action="/logout" class="hidden"></form>
