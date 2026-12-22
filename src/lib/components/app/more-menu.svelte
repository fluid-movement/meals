<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- static app routes, no base path; some routes land in later issues */
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { CLEAR_DATA_CACHES, type AppMessage } from '#lib/sw/messages.ts';
	import { cn } from '#lib/utils.js';
	import { setMode, userPrefersMode } from 'mode-watcher';
	import { moreIcon, moreNav, logoutIcon, themeChoices } from './nav-items.ts';

	let {
		class: className,
		iconClass,
		side = 'top',
		isActive
	}: {
		class?: string;
		/** Box around the trigger icon (the bottom bar's active pill). */
		iconClass?: string;
		side?: 'top' | 'right';
		isActive: (href: string) => boolean;
	} = $props();

	const MoreIcon = moreIcon;
	const LogoutIcon = logoutIcon;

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
		<span class={iconClass}><MoreIcon aria-hidden="true" class="size-6" /></span>
		<span>{de.nav.more}</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content {side} align="end" class={cn('min-w-48')}>
		{#each moreNav as item (item.href)}
			<DropdownMenu.Item class="min-h-11 text-base">
				{#snippet child({ props })}
					<a href={item.href} {...props} aria-current={isActive(item.href) ? 'page' : undefined}>
						<item.icon aria-hidden="true" />
						{item.label}
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/each}
		<DropdownMenu.Separator />
		<DropdownMenu.Group>
			<DropdownMenu.GroupHeading>{de.nav.theme}</DropdownMenu.GroupHeading>
			<DropdownMenu.RadioGroup
				value={userPrefersMode.current}
				onValueChange={(value) => setMode(value as (typeof themeChoices)[number]['value'])}
			>
				{#each themeChoices as choice (choice.value)}
					<DropdownMenu.RadioItem value={choice.value} class="min-h-11 text-base">
						<choice.icon aria-hidden="true" />
						{choice.label}
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Group>
		<DropdownMenu.Separator />
		<DropdownMenu.Item variant="destructive" class="min-h-11 text-base" onSelect={logout}>
			<LogoutIcon aria-hidden="true" />
			{de.nav.logout}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<form bind:this={logoutForm} method="POST" action="/logout" class="hidden"></form>
