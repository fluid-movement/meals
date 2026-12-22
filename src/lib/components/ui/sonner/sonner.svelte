<script lang="ts">
	import { mode } from 'mode-watcher';
	import { Toaster as Sonner, type ToasterProps as SonnerProps } from 'svelte-sonner';
	import Loader2Icon from '@lucide/svelte/icons/loader-circle';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
	import InfoIcon from '@lucide/svelte/icons/info';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-exclamation-point';

	let { ...restProps }: SonnerProps = $props();
</script>

<!-- Over an open sheet only a toast with a button (undo, sign in) takes taps: a plain one would cover
	the sheet's buttons, and stay for good when it slides through a resting mouse pointer. -->
<Sonner
	theme={mode.current}
	class="toaster group has-data-button:pointer-events-auto"
	style="--normal-bg: var(--color-popover); --normal-text: var(--color-popover-foreground); --normal-border: var(--color-border);"
	toastOptions={{
		classes: {
			toast: 'cn-toast'
		}
	}}
	{...restProps}
>
	{#snippet loadingIcon()}
		<Loader2Icon aria-hidden="true" class="size-4 animate-spin" />
	{/snippet}
	{#snippet successIcon()}
		<CircleCheckIcon aria-hidden="true" class="size-4" />
	{/snippet}
	{#snippet errorIcon()}
		<OctagonXIcon aria-hidden="true" class="size-4" />
	{/snippet}
	{#snippet infoIcon()}
		<InfoIcon aria-hidden="true" class="size-4" />
	{/snippet}
	{#snippet warningIcon()}
		<TriangleAlertIcon aria-hidden="true" class="size-4" />
	{/snippet}
</Sonner>
