<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- static app routes, no base path; some routes land in later issues */
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { dev } from '$app/env';
	import { navigating, page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import MoreMenu from '#lib/components/app/more-menu.svelte';
	import { mainNav, moreNav } from '#lib/components/app/nav-items.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { refreshDeviceToday } from '#lib/client-today.svelte.ts';
	import { TZ_COOKIE } from '#lib/date.ts';
	import { deviceTimeZone } from '#lib/i18n/format.ts';
	import {
		freshness,
		navigated,
		registerWorker,
		unregisterDevWorker,
		watchFreshness
	} from '#lib/sw/client.svelte.ts';
	import { de } from '#lib/i18n/de.ts';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The client owns "today": publish its zone so the server can derive event.locals.today.
	onMount(() => {
		const zone = deviceTimeZone();
		if (!zone) return;
		const current = document.cookie
			.split('; ')
			.find((c) => c.startsWith(`${TZ_COOKIE}=`))
			?.slice(TZ_COOKIE.length + 1);
		if (current !== encodeURIComponent(zone)) {
			document.cookie = `${TZ_COOKIE}=${encodeURIComponent(zone)}; path=/; max-age=31536000; SameSite=Lax`;
		}
	});

	// SvelteKit's own registration is off (vite.config.ts): no worker under `pnpm dev`, where a
	// leftover one is removed. In the build the worker caches pages for offline use.
	onMount(() => {
		if (!dev) registerWorker();
		else void unregisterDevWorker();
	});

	// A saved page may have a stale "today": re-derive it from the device after hydration and on focus.
	onMount(() => {
		refreshDeviceToday();
		watchFreshness(refreshDeviceToday);
	});
	afterNavigate(({ type, from, to }) => navigated(type, from, to, page.status));

	// The login page has no app shell (nav needs a session).
	const bare = $derived(page.url.pathname === '/login');

	const isActive = (href: string) =>
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);

	const moreActive = $derived(moreNav.some((item) => isActive(item.href)));

	const BrandIcon = icons.brand;

	// Toasts sit above the phone's tab bar and home indicator, clear of the page header's buttons.
	// Also used on desktop: the tab bar shows up to `md`, past sonner's own mobile breakpoint.
	const toastOffset = { bottom: 'calc(5rem + env(safe-area-inset-bottom))' };

	const linkBase =
		'press flex items-center justify-center gap-1 text-sm font-medium transition-colors';
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{de.app.name}</title>
</svelte:head>

<ModeWatcher disableHeadScriptInjection />
<Toaster
	position="bottom-center"
	richColors
	offset={toastOffset}
	mobileOffset={toastOffset}
	containerAriaLabel={de.toasts.region}
/>

<!-- A slow tap: the bar appears after a moment, and stays while the page is loaded in full (`inert`). -->
<div
	aria-hidden="true"
	data-loading={navigating.to ? '' : undefined}
	class="loading-bar fixed inset-x-0 top-[env(safe-area-inset-top)] z-60 h-1 bg-primary"
></div>

{#if freshness.stale}
	<div
		role="status"
		class="sticky top-0 z-50 bg-accent px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-center text-sm font-medium text-accent-foreground shadow-sm"
	>
		{de.offline.stale}
	</div>
{/if}

{#if bare}
	{@render children()}
{:else}
	<div class="min-h-dvh md:flex">
		<!-- Desktop: side nav -->
		<aside
			class="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-2 border-r bg-sidebar p-4 text-sidebar-foreground md:flex"
		>
			<a
				href="/plan"
				class="wobble mb-4 flex min-h-11 items-center gap-2 px-3 font-display text-2xl font-semibold"
			>
				<BrandIcon aria-hidden="true" class="size-7 shrink-0 text-primary" />{de.app.name}
			</a>
			<nav aria-label={de.nav.main} class="flex flex-col gap-1">
				{#each mainNav as item (item.href)}
					<a
						href={item.href}
						aria-current={isActive(item.href) ? 'page' : undefined}
						class={cn(
							linkBase,
							'min-h-12 justify-start rounded-2xl px-3 text-base',
							isActive(item.href)
								? 'bg-sidebar-primary text-sidebar-primary-foreground'
								: 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
						)}
					>
						<item.icon aria-hidden="true" class="size-6" />
						<span class="ml-2">{item.label}</span>
					</a>
				{/each}
				<MoreMenu
					side="right"
					{isActive}
					class={cn(
						linkBase,
						'min-h-12 w-full justify-start gap-2 rounded-2xl px-3 text-base',
						moreActive
							? 'bg-sidebar-primary text-sidebar-primary-foreground'
							: 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
					)}
				/>
			</nav>
		</aside>

		<!-- The planner's grid of days uses the full width on desktop. -->
		<main
			class={cn(
				'mx-auto w-full max-w-3xl min-w-0 flex-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-28 md:px-8 md:pb-10',
				isActive('/plan') && 'lg:max-w-none'
			)}
		>
			{@render children()}
		</main>

		<!-- Phone: bottom tab bar -->
		<nav
			aria-label={de.nav.main}
			class="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
		>
			<div class="mx-auto grid max-w-lg grid-cols-4">
				{#each mainNav as item (item.href)}
					<a
						href={item.href}
						aria-current={isActive(item.href) ? 'page' : undefined}
						class={cn(
							linkBase,
							'min-h-16 flex-col py-2',
							isActive(item.href) ? 'text-primary' : 'text-muted-foreground'
						)}
					>
						<span
							class={cn(
								'flex h-8 w-14 items-center justify-center rounded-full transition-colors',
								isActive(item.href) && 'bg-primary/15'
							)}
						>
							<item.icon aria-hidden="true" class="size-6" />
						</span>
						<span>{item.label}</span>
					</a>
				{/each}
				<!-- Same icon box as the links, so all labels share one baseline. -->
				<MoreMenu
					{isActive}
					class={cn(
						linkBase,
						'min-h-16 flex-col py-2',
						moreActive ? 'text-primary' : 'text-muted-foreground'
					)}
					iconClass={cn(
						'flex h-8 w-14 items-center justify-center rounded-full transition-colors',
						moreActive && 'bg-primary/15'
					)}
				/>
			</div>
		</nav>
	</div>
{/if}
