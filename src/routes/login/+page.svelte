<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { actionErrorMessage } from '#lib/action-errors.ts';
	import { de } from '#lib/i18n/de.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let submitting = $state(false);
</script>

<svelte:head>
	<title>{de.login.submit} · {de.app.name}</title>
</svelte:head>

<div class="flex min-h-dvh items-center justify-center px-4 py-10">
	<Card.Root class="w-full max-w-sm">
		<Card.Header class="text-center">
			<div aria-hidden="true" class="wobble mb-2 flex justify-center text-primary">
				<icons.brand aria-hidden="true" class="size-16 shrink-0" />
			</div>
			<Card.Title class="font-display text-2xl"><h1>{de.login.title}</h1></Card.Title>
			<Card.Description>{de.login.subtitle}</Card.Description>
		</Card.Header>
		<Card.Content>
			<form
				method="POST"
				class="flex flex-col gap-4"
				{@attach fromAction(enhance, () => () => {
					submitting = true;
					return async ({ result, update }) => {
						// update() on an error would swap the whole page for the error page.
						if (result.type === 'error') toast.error(actionErrorMessage(result));
						else await update({ reset: false });
						submitting = false;
					};
				})}
			>
				<div class="flex flex-col gap-2">
					<Label for="username">{de.login.username}</Label>
					<Input
						id="username"
						name="username"
						type="text"
						autocomplete="username"
						autocapitalize="none"
						autocorrect="off"
						spellcheck={false}
						required
						value={form?.username ?? ''}
					/>
				</div>
				<div class="flex flex-col gap-2">
					<Label for="password">{de.login.password}</Label>
					<Input
						id="password"
						name="password"
						type="password"
						autocomplete="current-password"
						required
					/>
				</div>
				{#if form?.error}
					<Alert.Root variant="destructive">
						<Alert.Description>{form.error}</Alert.Description>
					</Alert.Root>
				{/if}
				<Button type="submit" disabled={submitting} size="touch" class="press">
					{submitting ? de.login.submitting : de.login.submit}
				</Button>
			</form>
		</Card.Content>
	</Card.Root>
</div>
