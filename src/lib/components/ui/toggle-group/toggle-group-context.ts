// Kept in a .ts module (not the component's module script) so type-aware lint can resolve it.
import { getContext, setContext } from 'svelte';
import { toggleVariants } from '#lib/components/ui/toggle/toggle-variants.js';
import type { VariantProps } from 'tailwind-variants';

type ToggleVariants = VariantProps<typeof toggleVariants>;

interface ToggleGroupContext extends ToggleVariants {
	spacing?: number;
	orientation?: 'horizontal' | 'vertical';
}

export function setToggleGroupCtx(props: ToggleGroupContext) {
	setContext('toggleGroup', props);
}

export function getToggleGroupCtx() {
	return getContext<Required<ToggleGroupContext>>('toggleGroup');
}
