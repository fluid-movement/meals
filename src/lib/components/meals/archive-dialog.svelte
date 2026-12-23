<!-- Asks before a meal is archived; posts its id to `action`. -->
<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { de, t } from '#lib/i18n/de.ts';
	import { submitForm } from '#lib/submit-form.ts';

	let {
		open = $bindable(false),
		mealId,
		name,
		action
	}: { open?: boolean; mealId: string; name: string; action: string } = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title class="text-xl wrap-anywhere">
				{t('meals.archiveConfirmTitle', { name })}
			</Dialog.Title>
			<Dialog.Description>{de.meals.archiveConfirmText}</Dialog.Description>
		</Dialog.Header>
		<form
			method="POST"
			{action}
			class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
			{@attach submitForm({ success: de.meals.archived, onsuccess: () => (open = false) })}
		>
			<input type="hidden" name="id" value={mealId} />
			<Button type="button" variant="ghost" onclick={() => (open = false)}>
				{de.common.cancel}
			</Button>
			<Button type="submit" variant="destructive">{de.meals.archive}</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>
